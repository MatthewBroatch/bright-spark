/**
 * Which way the power comes and goes. Everything here can work perfectly and still be wrong: fed past the main switch
 * or a breaker, back to front, or home down the earth. Read off the copper alone, with nothing switched on.
 */
import type { DeviceSpec, Installation, Positions, SafetyIssue, TerminalRef } from '../shared/types';
import { terminalsOf } from '../shared/devices';
import { earthTerminal, poles } from './circuit';
import { createInstallation } from './installation';
import { GOOD_JOINT, Judge } from './judge';
import { capital, nameOf, nameOfEnd } from './names';

/** Below this, insulation has failed. BS 7671 asks for at least 1 MΩ. */
const INSULATION = 1e6;

const ownerOf = (t: TerminalRef) => t.slice(0, t.indexOf('.'));
const isEarth = (t: TerminalRef) => t.endsWith('.E');
/** What the mark beside the screw says it is for. */
const mark = (t: TerminalRef) => (/\.(L|LOOP|SL)$/.test(t) ? 'L' : t.endsWith('.N') ? 'N' : null);
const specs = (inst: Installation) => Object.values(inst.devices).map(d => d.spec);
const terminals = (spec: DeviceSpec) => terminalsOf(spec).map(t => `${spec.id}.${t.id}`);
const isBoard = (spec: DeviceSpec) => spec.type === 'consumer-unit';
const isOrigin = (spec: DeviceSpec) => isBoard(spec) || spec.type === 'supply';

/** The thing people touch, if something is plugged in there. */
const inUse = (spec: DeviceSpec) => (spec.type === 'socket' && spec.props?.load ? `the ${spec.props.load.name.toLowerCase()}` : nameOf(spec));
/** Something with a load on it makes the best example. */
const example = (list: DeviceSpec[]) => list.find(d => d.props?.load) ?? list.find(d => poles(d)) ?? list[0];

/** The wire that runs from one kind of terminal to another: the end the player can move, or else the `from` end. */
function crossing(inst: Installation, from: (t: TerminalRef) => boolean, to: (t: TerminalRef) => boolean): TerminalRef | undefined {
  const runs = [
    ...Object.values(inst.cables).flatMap(({ spec }) => spec.cores.map(c => ([0, 1] as const).map(e => ({ t: inst.landings[`${spec.id}:${e}:${c.id}`], locked: !!spec.ends[e].locked })))),
    ...Object.values(inst.wires).map(w => [w.from, w.to].map(t => ({ t, locked: !!w.locked }))),
  ];
  for (const [a, b] of runs) {
    if (!a.t || !b.t) continue;
    const pair = from(a.t) && to(b.t) ? [a, b] : from(b.t) && to(a.t) ? [b, a] : null;
    if (pair) return (pair.find(x => !x.locked) ?? pair[0]).t!;
  }
}

/** With the main switch off, or every breaker off, nothing past the board may be live. */
export function neverOff(j: Judge): SafetyIssue[] {
  const { inst } = j;
  const boards = specs(inst).filter(isBoard);
  if (!boards.length) return [];
  const beyond = new Set(specs(inst).filter(d => d.type !== 'supply').flatMap(terminals).filter(t => !isEarth(t) && !boards.some(b => t.startsWith(`${b.id}.IN.`))));
  const mainOff = j.passive(Object.fromEntries(boards.map(b => [b.id, false])));
  const waysOff = j.passive({}, { waysOpen: true });

  const look = ({ c, same }: typeof mainOff, refs: number[], hint: (name: string) => string): SafetyIssue[] => {
    const joined = (t: TerminalRef) => refs.some(r => same(t, r));
    const reached = [...beyond].filter(joined);
    if (!reached.length) return [];
    const owners = specs(inst).filter(d => !isBoard(d) && reached.some(t => ownerOf(t) === d.id));
    const at = crossing(inst, t => !beyond.has(t) && joined(t), t => beyond.has(t) && joined(t)) ?? c.net.names[c.net.node(reached[0])];
    return [{ kind: 'always-live', at, hint: hint(owners.length ? nameOf(example(owners)) : 'one of the breakers') }];
  };
  const main = look(mainOff, mainOff.c.lines, name => `The live still reaches ${name} with the main switch off, so whoever works there next gets a shock.`);
  if (main.length) return main;
  // Tails crossed at the main switch put every breaker in the neutral. That is one mistake, and `backwards` names it.
  if (boards.some(b => swappedAt(j, b))) return [];
  const ways = look(waysOff, waysOff.c.lines, name => `The live reaches ${name} without going through a breaker, so nothing cuts it off when a fault starts a fire or gives someone a shock.`);
  if (ways.length) return ways;
  return look(mainOff, mainOff.c.neutrals, name => `The neutral to ${name} misses the main switch, so it stays joined to the street while whoever works there thinks everything is off.`);
}

/** The board's own earth must not depend on an accessory: take that off the wall and the whole building loses its earth. */
export function borrowedEarth(j: Judge): SafetyIssue[] {
  const { inst } = j;
  const { c, group } = j.passive({}, { waysOpen: true, switchesOpen: true });
  const accessories = specs(inst).filter(d => !isOrigin(d) && d.type !== 'met' && d.type !== 'connector' && d.type !== 'plug-13a' && earthTerminal(d));
  const nodes = new Set(accessories.map(d => c.net.node(earthTerminal(d)!)));
  const without = c.net.groups(GOOD_JOINT, i => nodes.has(c.net.branches[i].a) || nodes.has(c.net.branches[i].b));
  return specs(inst).filter(isBoard).flatMap((board): SafetyIssue[] => {
    const bar = c.net.node(earthTerminal(board)!);
    if (!c.earths.some(e => group[e] === group[bar]) || c.earths.some(e => without[e] === without[bar])) return [];
    const onSource = (t: TerminalRef) => c.earths.some(e => without[e] === without[c.net.node(t)]);
    const at = crossing(inst, onSource, t => nodes.has(c.net.node(t))) ?? earthTerminal(board)!;
    const via = accessories.find(d => d.id === ownerOf(at));
    return [{ kind: 'borrowed-earth', at, hint: `The main earth reaches ${nameOf(board)} only through ${via ? nameOf(via) : 'something on the wall'}, so one loose screw there takes the earth off every metal thing people touch.` }];
  });
}

/** Load current goes home on neutral. Never down an earth, not even part of it. */
export function earthReturn(j: Judge, sets: Positions[]): SafetyIssue[] {
  const { inst } = j;
  for (const set of sets) {
    const { c, same } = j.passive(set);
    const on = (t: TerminalRef, refs: number[]) => refs.some(r => same(t, r));
    if (c.earths.some(e => c.lines.some(l => same(e, l)))) continue;      // a dead short: that trips, and says so
    const earthed = (t: TerminalRef) => on(t, c.earths);
    const at = () => crossing(inst, t => isEarth(t) && earthed(t), t => !isEarth(t) && earthed(t));
    const user = specs(inst).find(d => {
      const p = isOrigin(d) ? null : poles(d);
      const all = p && [...p.line, ...p.neutral].map(t => `${d.id}.${t}`);
      return !!all && all.some(earthed) && all.some(t => on(t, c.lines));
    });
    const mixed = c.neutrals.some(n => c.earths.some(e => same(n, e)));
    if (!user && !mixed) continue;
    const where = at() ?? (user ? `${user.id}.${poles(user)!.neutral[0]}` : c.net.names[c.neutrals[0]]);
    const hint = mixed
      ? `Neutral and earth are joined at ${nameOf(inst.devices[ownerOf(where)].spec)}, so everyday current runs through the earth wires and one coming loose could shock whoever touches the metal.`
      : `The current from ${inUse(user!)} goes home down an earth wire, so if that wire comes loose the metal goes live for whoever touches it.`;
    return [{ kind: 'earth-return', at: where, hint }];
  }
  return [];
}

/** Fed backwards: neutral on its live side, live on its neutral side. It runs, so nobody notices. */
function reversedWhen(j: Judge, spec: DeviceSpec): ReturnType<Judge['passive']> | undefined {
  const p = poles(spec);
  if (!p) return;
  for (const set of j.everythingOn()) {
    const net = j.passive(set);
    const on = (t: string, refs: number[]) => refs.some(r => net.same(`${spec.id}.${t}`, r));
    if (p.line.some(t => on(t, net.c.neutrals)) && p.neutral.some(t => on(t, net.c.lines))) return net;
  }
}

/** Where live and neutral changed places on the way to this device, or null if they didn't. */
export function swappedAt(j: Judge, spec: DeviceSpec): TerminalRef | null {
  const net = reversedWhen(j, spec);
  if (!net) return null;
  const { inst } = j;
  const joined = (t: TerminalRef, refs: number[]) => refs.some(r => net.same(t, r));
  const cableEnd = (cable: string, e: 0 | 1) => {
    const { spec: s } = inst.cables[cable];
    const landed = s.cores.flatMap(core => { const t = inst.landings[`${cable}:${e}:${core.id}`]; return t && mark(t) ? [{ t, core: core.id }] : []; });
    const good = (t: TerminalRef) => joined(t, mark(t) === 'L' ? net.c.lines : net.c.neutrals);
    const bad = (t: TerminalRef) => joined(t, mark(t) === 'L' ? net.c.neutrals : net.c.lines);
    return {
      state: !landed.length ? null : landed.every(x => good(x.t)) ? 'right' : landed.every(x => bad(x.t)) ? 'wrong' : null,
      devices: landed.map(x => ownerOf(x.t)), at: landed.find(x => mark(x.t) === 'L')?.t,
      crossed: landed.some(x => (x.core === 'L' || x.core === 'N') && x.core !== mark(x.t)), locked: !!s.ends[e].locked,
    };
  };
  // Walk back towards the board until a cable goes in the right way round and comes out the wrong way.
  const queue = [spec.id], seen = new Set(queue);
  for (const id of queue) {
    for (const cable of Object.keys(inst.cables)) for (const e of [0, 1] as const) {
      const near = cableEnd(cable, e);
      if (near.state !== 'wrong' || !near.devices.includes(id)) continue;
      const far = cableEnd(cable, e ? 0 : 1);
      if (far.state === 'right') {
        const score = (x: typeof near) => Number(x.crossed) * 2 + Number(!x.locked);
        const at = (score(far) > score(near) ? far : near).at;
        if (at) return at;
      }
      if (far.state === 'wrong') for (const d of far.devices) if (!seen.has(d)) { seen.add(d); queue.push(d); }
    }
  }
  return `${spec.id}.${poles(spec)!.line[0]}`;
}

/** Live and neutral the right way round at everything in use. One issue for each place they were swapped. */
export function backwards(j: Judge): SafetyIssue[] {
  const { inst } = j;
  const roots = new Map<TerminalRef, DeviceSpec[]>();
  for (const spec of specs(inst)) {
    const at = spec.type === 'supply' ? null : swappedAt(j, spec);
    if (at) roots.set(at, [...(roots.get(at) ?? []), spec]);
  }
  return [...roots].map(([at, hurt]): SafetyIssue => {
    const victim = example(hurt.filter(d => !isBoard(d)).length ? hurt.filter(d => !isBoard(d)) : hurt);
    const place = inst.devices[ownerOf(at)].spec;
    const start = `Live and neutral are swapped at ${nameOf(place)}`;
    const off = inUse(victim) === nameOf(place) ? 'it' : inUse(victim);
    return {
      kind: 'swapped', at,
      hint: victim.type === 'light' || victim.type === 'ceiling-rose'
        ? `${start}, so it lights, but the outside of a screw-in bulb holder is live, right where fingers go.`
        : `${start}, so ${off} can be off and still shock whoever opens it.`,
    };
  });
}

/** Live arrives and has no way home. Nothing works, so everybody takes it for dead. */
export function halfFed(j: Judge): SafetyIssue[] {
  const nets = j.everythingOn().map(set => j.passive(set));
  return specs(j.inst).flatMap((spec): SafetyIssue[] => {
    const p = isOrigin(spec) ? null : poles(spec);
    if (!p) return [];
    const reaches = (ids: string[], refs: 'lines' | 'neutrals' | 'earths') => nets.some(({ c, same }) => ids.some(t => c[refs].some(r => same(`${spec.id}.${t}`, r))));
    const stuck = (live: string[], back: string[]) => reaches(live, 'lines') && !reaches(back, 'neutrals') && !reaches(back, 'earths');
    if (!stuck(p.line, p.neutral) && !stuck(p.neutral, p.line)) return [];
    return [{ kind: 'half-fed', at: `${spec.id}.${p.neutral[0]}`, hint: `The live gets to ${nameOf(spec)} but has no way home, so it looks dead and would still shock whoever opens it.` }];
  });
}

/** Which breakers feed each device. */
function feeders(j: Judge): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const ways = specs(j.inst).filter(isBoard).flatMap(b => (b.props?.ways ?? []).filter(w => w.kind !== 'spare').map(w => `${b.id}.${w.id}`));
  for (const set of j.everythingOn()) {
    const { same } = j.passive(set, { waysOpen: true });
    for (const spec of specs(j.inst).filter(d => !isOrigin(d))) for (const way of ways) {
      if (terminals(spec).some(t => !isEarth(t) && same(t, `${way}.L`))) (out.get(spec.id) ?? out.set(spec.id, new Set()).get(spec.id)!).add(way);
    }
  }
  return out;
}

/** A breaker turns off what its label says, and nothing has two. The job as we found it says which circuit is which. */
export function wrongBreaker(j: Judge): SafetyIssue[] {
  const before = feeders(new Judge(j.level, createInstallation(j.level), [])), now = feeders(j);
  const out = new Map<string, SafetyIssue>();
  for (const spec of specs(j.inst)) {
    const [was, is] = [[...(before.get(spec.id) ?? [])], [...(now.get(spec.id) ?? [])]];
    if (is.length > 1) {
      const extra = is.find(w => !was.includes(w))!;
      out.set(extra ?? is[0], { kind: 'wrong-breaker', at: `${extra ?? is[0]}.L`, hint: `Two breakers feed ${nameOf(spec)}, so switching one off isn’t enough, and whoever works there next could get a shock.` });
    } else if (was.length === 1 && is.length === 1 && was[0] !== is[0] && !out.has(was[0])) {
      const [board, way] = [ownerOf(was[0]), was[0].slice(was[0].indexOf('.') + 1)];
      const label = j.inst.devices[board].spec.props!.ways!.find(w => w.id === way)!.label;
      out.set(was[0], { kind: 'wrong-breaker', at: `${was[0]}.L`, hint: `The breaker marked “${label}” no longer turns off ${nameOf(spec)}, so whoever trusts that label could get a shock.` });
    }
  }
  return [...out.values()];
}

/** Neutral counts as live. No bare end may hang off it, and no damaged cable may be left joined to it. */
export function looseNeutral(j: Judge): SafetyIssue[] {
  const { inst } = j;
  const { c } = j.passive({});
  const group = c.net.groups(INSULATION);
  const onNeutral = (n: string) => c.neutrals.some(r => group[r] === group[c.net.node(n)]);
  const onLive = (n: string) => c.lines.some(r => group[r] === group[c.net.node(n)]);
  const ends = Object.keys(inst.landings).filter(e => !inst.landings[e] && onNeutral(e) && !onLive(e))
    .map((at): SafetyIssue => ({ kind: 'loose-neutral', at, hint: `${capital(nameOfEnd(inst, at))} is joined to the neutral, so a broken neutral anywhere could make it live for the next hand in there.` }));
  if (ends.length) return ends;
  return inst.faults.flatMap((f): SafetyIssue[] => {
    if (f.kind !== 'core-to-core') return [];
    const cores = f.cores.map(k => `${f.cable}~${k}`);
    if (!cores.some(onNeutral) || cores.some(onLive)) return [];
    // Both cores on neutral is one wire as far as the damage goes. One on neutral and one on earth is a leak.
    const copper = c.net.groups(GOOD_JOINT);
    if (copper[c.net.node(cores[0])] === copper[c.net.node(cores[1])]) return [];
    const at = [0, 1].flatMap(e => f.cores.map(k => inst.landings[`${f.cable}:${e}:${k}`])).find(t => t && c.neutrals.some(r => copper[r] === copper[c.net.node(t)]));
    return at ? [{ kind: 'loose-neutral', at, hint: `The damaged cable is still joined to the neutral at ${nameOf(inst.devices[ownerOf(at)].spec)}, so it can leak into the earth and shock whoever touches the metal.` }] : [];
  });
}
