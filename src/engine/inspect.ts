/** Mo's walk round with the tester: what would hurt the next person, however well the job seems to work. */
import type { DeviceSpec, Installation, Positions, SafetyIssue, WiringLevel } from '../shared/types';
import { build, earthTerminal, hasMetalCase, isSwitch, poles, type Circuit } from './circuit';
import { GOOD_JOINT, Judge, UNPOWERED, type Run } from './judge';
import { capital, nameOf, nameOfEnd } from './names';
import { DANGER_VOLTS, shockAt } from './solve';

const FULL_TABLE = 6;                 // up to this many switches, try every combination

export function inspect(level: WiringLevel, inst: Installation): SafetyIssue[] {
  return findIssues(new Judge(level, inst, []));
}

/**
 * Switch positions worth trying. All of them on a normal job. On a big board: every mix of the first few two-way
 * switches, then each switch flipped by itself from everything on, and from everything off.
 */
function positions(j: Judge): Positions[] {
  const ids = Object.values(j.inst.devices).filter(d => isSwitch(d.spec.type)).map(d => d.spec.id);
  if (ids.length <= FULL_TABLE) return j.combos(ids);
  const all = (on: boolean) => Object.fromEntries(ids.map(id => [id, on]));
  return [...j.everythingOn(), all(false), ...ids.flatMap(id => [{ ...all(true), [id]: false }, { ...all(false), [id]: true }])];
}

interface Shock { volts: number; amps: number }

/** What would give a person a shock, by node name. */
function liveNow(j: Judge, set: Positions, places: string[]): Map<string, Shock> {
  const out = new Map<string, Shock>();
  const look = (c: Circuit, v: Float64Array, also: (node: number) => boolean) => {
    for (const p of places) {
      const node = c.net.index.get(p);
      if (node === undefined || Math.abs(v[node]) <= DANGER_VOLTS || !also(node)) continue;
      const amps = shockAt(c, v, node);
      if (amps > (out.get(p)?.amps ?? 0)) out.set(p, { volts: Math.abs(v[node]), amps });
    }
  };
  const run: Run = j.run(set);
  look(run.circuit, run.v, () => true);
  if (run.trouble) {
    // Something tripped, so part of the job went dead before anyone could look. Resetting it brings this back, unless
    // it is held down by copper to neutral or earth: that is the short itself, and the trip has dealt with it.
    const inst = j.positioned(set);
    const { c: bare, group } = j.passive(set);
    const held = new Set([...bare.neutrals, ...bare.earths].map(n => group[n]));
    const c = build(inst);
    look(c, c.net.solve(), node => !held.has(group[bare.net.node(c.net.names[node])]));
  }
  return out;
}

/** Is it part of the job? A socket on the bench with nothing wired to it can't hurt anyone. */
function inService(inst: Installation, spec: DeviceSpec): boolean {
  if (spec.type === 'consumer-unit' || spec.type === 'pipe') return true;
  const landed = [...Object.values(inst.landings), ...Object.values(inst.wires).flatMap(w => [w.from, w.to])];
  return landed.some(t => t && t.startsWith(`${spec.id}.`) && t !== `${spec.id}.E`);
}

function needsEarth(spec: DeviceSpec): boolean {
  if (!earthTerminal(spec) || spec.type === 'supply' || spec.type === 'met') return false;
  const doubleInsulated = spec.props?.load?.classI === false && !spec.props.metalPlate;
  return !(doubleInsulated && (spec.type === 'appliance' || spec.type === 'light'));
}

/** Fed backwards: neutral on its live side, live on its neutral side. It runs, so nobody notices. */
export function reversed(j: Judge, spec: DeviceSpec): boolean {
  const p = poles(spec);
  return !!p && j.everythingOn().some(set => {
    const { c, same } = j.passive(set);
    const on = (t: string, refs: number[]) => refs.some(r => same(`${spec.id}.${t}`, r));
    return p.line.some(t => on(t, c.neutrals)) && p.neutral.some(t => on(t, c.lines));
  });
}

export function findIssues(j: Judge): SafetyIssue[] {
  const { inst } = j;
  const devices = Object.values(inst.devices).map(d => d.spec);
  if (!devices.some(d => d.type === 'supply' || d.type === 'consumer-unit' || d.type === 'plug-13a')) return [];

  const earths = new Map(devices.flatMap(spec => { const e = earthTerminal(spec); return e ? [[e, spec] as const] : []; }));
  const loose = Object.keys(inst.landings).filter(end => !inst.landings[end]);
  const worst = new Map<string, Shock & { times: number }>();
  let tried = 0;
  for (const set of positions(j)) {
    tried++;
    for (const [at, shock] of liveNow(j, set, [...earths.keys(), ...loose])) {
      const before = worst.get(at);
      worst.set(at, { ...(before && before.amps >= shock.amps ? before : shock), times: (before?.times ?? 0) + 1 });
    }
  }
  const verb = (at: string) => (worst.get(at)!.times === tried ? 'is live' : 'can go live');
  const volts = (at: string) => Math.round(worst.get(at)!.volts);
  const live = [...worst.keys()].sort((a, b) => worst.get(b)!.amps - worst.get(a)!.amps);

  const metal = live.filter(at => earths.has(at))
    .sort((a, b) => Number(hasMetalCase(earths.get(b)!)) - Number(hasMetalCase(earths.get(a)!)))
    .map((at): SafetyIssue => ({ kind: 'live-metal', at, volts: volts(at), hint: liveMetal(earths.get(at)!, verb(at)) }));

  const ends = live.filter(at => !earths.has(at))
    .map((at): SafetyIssue => ({ kind: 'live-end', at, volts: volts(at), hint: `${capital(nameOfEnd(inst, at))} ${verb(at)}, and the next hand in there will find it.` }));

  // An earth has to be there whatever is switched off, so nothing may rely on a switch or a breaker to complete it.
  const c = build(j.positioned({}), { ...UNPOWERED, waysOpen: true, switchesOpen: true });
  const group = c.net.groups(GOOD_JOINT);
  const main = new Set(c.earths.map(e => group[e]));
  const unearthed = [...earths]
    .filter(([at, spec]) => needsEarth(spec) && inService(inst, spec) && !worst.has(at) && !main.has(group[c.net.node(at)]))
    .sort(([, a], [, b]) => rank(a) - rank(b))
    .map(([at, spec]): SafetyIssue => ({ kind: 'no-earth', at, hint: noEarth(spec) }));

  const backwards = devices.filter(spec => (spec.type === 'ceiling-rose' || spec.type === 'light') && reversed(j, spec))
    .map((spec): SafetyIssue => ({ kind: 'swapped', at: `${spec.id}.${poles(spec)!.line[0]}`, hint: `Live and neutral are swapped at ${nameOf(spec)}. It lights, but the outside of a screw-in bulb holder goes live, right where fingers go.` }));

  return [...metal, ...ends, ...unearthed, ...backwards];
}

/** The board first, since everything hangs off it. Then metal people touch every day. */
const rank = (spec: DeviceSpec) => (spec.type === 'consumer-unit' ? 0 : hasMetalCase(spec) ? 1 : 2);
const pluggedIn = (spec: DeviceSpec) => (spec.type === 'socket' && spec.props?.load && spec.props.load.classI !== false ? `the ${spec.props.load.name.toLowerCase()}` : null);

function liveMetal(spec: DeviceSpec, verb: string): string {
  if (spec.type === 'consumer-unit') return `The earth bar in ${nameOf(spec)} ${verb}, so every metal thing in the building could shock whoever touches it.`;
  const load = pluggedIn(spec) ?? (hasMetalCase(spec) ? nameOf(spec) : null);
  if (load) return `The metal on ${load} ${verb}, so the next person to touch it gets a shock.`;
  return `The earth terminal in ${nameOf(spec)} ${verb}, so whoever opens it up or touches its metal parts gets a shock.`;
}

function noEarth(spec: DeviceSpec): string {
  if (spec.type === 'consumer-unit') return `${capital(nameOf(spec))} has no way back to the main earth, so a fault anywhere could leave metal live for whoever touches it.`;
  const load = pluggedIn(spec);
  if (load) return `The earth at ${nameOf(spec)} goes nowhere, so one loose wire in ${load} would shock whoever touches it.`;
  return `The earth at ${nameOf(spec)} goes nowhere, so one loose wire inside would shock whoever touches it.`;
}
