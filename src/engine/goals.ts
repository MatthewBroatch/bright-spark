/** Judges what the wiring DOES. Nothing here ever looks at the level's reference answer. */
import type { Action, CoreEndRef, DeviceSpec, Goal, GoalResult, Installation, WiringLevel } from '../shared/types';
import { build, earthTerminal, isMultiway, isSmart, isSwitch, poles, switchedTerminals } from './circuit';
import { findIssues } from './inspect';
import { handsOn, isolationStory } from './isolation';
import { GOOD_JOINT, Judge, UNPOWERED } from './judge';
import { capital, nameOf } from './names';
import { terminalsOf } from '../shared/devices';
import { swappedAt } from './routes';
import { deviceResults, settle } from './solve';
import { capacityFor } from './tables';
import { brokenStill, troubleStill } from './trouble';

const DARK = 0.02;

type Of<K extends Goal['kind']> = Extract<Goal, { kind: K }>;

function truthTable(j: Judge, g: Of<'truth-table'>): boolean {
  // Two-way rockers have no marked "on". Crossed strappers turn the table upside down and are still good wiring.
  const rockers = [...new Set(g.rows.flatMap(r => Object.keys(r.set)))].filter(id => isMultiway(j.inst.devices[id]?.spec.type));
  return [null, ...rockers].some(turned => holds(j, turned === null ? g.rows : g.rows.map(r =>
    (turned in r.set ? { ...r, set: { ...r.set, [turned]: !r.set[turned] } } : r))));
}

function holds(j: Judge, rows: Of<'truth-table'>['rows']): boolean {
  if (!rows.length) return false;
  const everWorks = new Set(rows.flatMap(r => r.working ?? []));
  for (const row of rows) {
    const run = j.run(row.set);
    if (run.trouble) return false;
    if (row.working?.some(id => !run.working.has(id))) return false;
    if (row.dead?.some(id => run.working.has(id) || run.level(id) > DARK)) return false;
  }
  // "Dead when off" means nothing for a lamp that never lights.
  const onlyDead = [...new Set(rows.flatMap(r => r.dead ?? []))].filter(id => !everWorks.has(id));
  const switches = [...new Set(rows.flatMap(r => Object.keys(r.set)))];
  return onlyDead.every(id => j.combos(switches).some(set => j.run(set).working.has(id)));
}

/** The light won't work because a smart switch has no power for itself. Say which of its two wires is missing. */
function dozing(j: Judge): string | undefined {
  const sets = j.everythingOn();
  if (sets.some(set => j.run(set).trouble)) return;
  for (const { spec } of Object.values(j.inst.devices)) {
    if (!isSmart(spec.type) || sets.some(set => j.run(set).working.has(spec.id))) continue;
    // Its own contact left open: live that only arrives through itself doesn't count.
    const nets = sets.map(set => j.passive(set, { asleep: 'all' }));
    const reaches = (t: string, refs: 'lines' | 'neutrals') => nets.some(({ c, same }) => c[refs].some(r => same(`${spec.id}.${t}`, r)));
    const why = !reaches('L', 'lines') ? ', because its L has no live' : !reaches('N', 'neutrals') ? ', because its N isn’t joined to neutral' : '';
    return `${capital(nameOf(spec))} is asleep${why}.`;
  }
}

function polarity(j: Judge, spec: DeviceSpec): boolean {
  const isBulb = spec.type === 'bulb-lv' || spec.type === 'resistor';
  if (isBulb) return j.everythingOn().some(set => j.run(set).working.has(spec.id));
  const p = poles(spec);
  if (!p) return false;
  let connected = false;
  for (const set of j.everythingOn()) {
    // A light behind a smart switch that never wakes isn't on the live, however good the copper looks.
    const { c, same } = j.passive(set, { asleep: j.run(set).circuit.asleep });
    const on = (t: string, refs: number[]) => refs.some(r => same(`${spec.id}.${t}`, r));
    const line = [...p.line, ...(spec.type === 'ceiling-rose' ? ['LOOP'] : [])];
    if (line.some(t => on(t, c.neutrals) || on(t, c.earths))) return false;
    if (p.neutral.some(t => on(t, c.lines) || on(t, c.earths))) return false;
    if (p.line.every(t => on(t, c.lines)) && p.neutral.every(t => on(t, c.neutrals))) connected = true;
  }
  return connected;
}

/** Wired backwards is the commonest slip of all, and a lamp still lights, so say so in as many words. */
function swapped(j: Judge, spec?: DeviceSpec): { why?: string; at?: string } {
  const p = spec && poles(spec);
  if (!spec || !p || spec.type === 'bulb-lv' || spec.type === 'resistor') return {};
  const at = swappedAt(j, spec);
  return at ? { why: `Live and neutral are swapped at ${nameOf(j.inst.devices[at.split('.')[0]].spec)}. It may still work, but things can look off and still give you a shock.`, at } : {};
}

function switchInLine(j: Judge, spec: DeviceSpec): boolean {
  if (!isSwitch(spec.type)) return false;
  const terminals = switchedTerminals(spec.type).map(t => `${spec.id}.${t}`);
  let reachesLine = false, controls = false;
  for (const others of j.everythingOn([spec.id])) {
    const states = [true, false].map(on => ({ ...others, [spec.id]: on }));
    for (const set of states) {
      const { c, same } = j.passive(set);
      if (terminals.some(t => [...c.neutrals, ...c.earths].some(r => same(t, r)))) return false;
      if (terminals.some(t => c.lines.some(r => same(t, r)))) reachesLine = true;
    }
    const [on, off] = states.map(s => j.run(s).working);
    // Falling asleep is not switching something.
    const differs = [...on].some(id => id !== spec.id && !off.has(id)) || [...off].some(id => id !== spec.id && !on.has(id));
    if (differs) controls = true;
  }
  return reachesLine && controls;
}

function earthed(j: Judge, spec: DeviceSpec, maxOhms = 1): boolean {
  const e = earthTerminal(spec);
  if (!e) return false;
  const c = build(j.positioned({}), UNPOWERED);
  const node = c.net.node(e);
  return c.earths.some(ref => c.net.ohms(node, ref) <= maxOhms);
}

/** Cores of a cable that run unbroken from end to end. */
function wholeCores(inst: Installation, cable: string) {
  const snapped = (core: string) => inst.faults.some(f => f.kind === 'open-core' && f.cable === cable && f.core === core);
  return inst.cables[cable].spec.cores.filter(c => !snapped(c.id));
}

function sleeved(inst: Installation, end: CoreEndRef, colour: string): boolean {
  if (inst.sleeves[end] === colour) return true;
  const [cable, , core] = end.split(':');
  return !inst.sleeves[end] && inst.cables[cable]?.spec.cores.find(c => c.id === core)?.colour === colour;
}

/** null when the ring is good, otherwise what is wrong with it. */
export function ringProblem(j: Judge, cables: string[]): string | null {
  const named = new Set(cables);
  if (!named.size || [...named].some(id => !j.inst.cables[id])) return 'The ring is missing a cable.';
  const c = build(j.positioned({}), { ...UNPOWERED, waysOpen: true, switchesOpen: true });
  const { net } = c;
  const isRingCore = (i: number) => {
    const name = net.names[net.branches[i].a].includes('~') ? net.names[net.branches[i].a] : net.names[net.branches[i].b];
    return name.includes('~') && named.has(name.split('~')[0]);
  };
  const group = net.groups(1, isRingCore);
  const at = (name: string) => group[net.node(name)];

  interface Edge { cable: string; a: number; b: number }
  const edges: Edge[] = [];
  for (const id of named) {
    for (const core of wholeCores(j.inst, id)) {
      edges.push({ cable: id, a: at(`${id}:0:${core.id}`), b: at(`${id}:1:${core.id}`) });
    }
  }
  const reach = (from: number) => {
    const nodes = new Set([from]);
    const found = new Set<Edge>();
    for (let grew = true; grew;) {
      grew = false;
      for (const e of edges) {
        if (found.has(e) || !(nodes.has(e.a) || nodes.has(e.b))) continue;
        found.add(e); nodes.add(e.a); nodes.add(e.b); grew = true;
      }
    }
    return { nodes, found };
  };

  const ways = Object.values(j.inst.devices).flatMap(d => (d.spec.props?.ways ?? []).filter(w => w.kind !== 'spare').map(w => `${d.spec.id}.${w.id}`));
  const way = ways.map(w => ({ w, size: reach(at(`${w}.L`)).found.size })).sort((a, b) => b.size - a.size)[0];
  if (!way?.size) return 'No live from the board reaches the ring.';

  const legs = ([['L', 'live'], ['N', 'neutral'], ['E', 'earth']] as const).map(([t, name]) => ({ name, ...reach(at(`${way.w}.${t}`)) }));
  const seen = new Map<number, string>();
  for (const { nodes, name } of legs) {
    for (const n of nodes) {
      const other = seen.get(n);
      if (other) return `The ${other} and ${name} are joined together somewhere on the ring.`;
      seen.set(n, name);
    }
  }
  if (ways.some(w => w !== way.w && legs[0].nodes.has(at(`${w}.L`)))) return 'The ring sets off from one breaker and comes back to another. Both ends of a ring share one breaker.';
  for (const { name, found } of legs) {
    const degree = new Map<number, number>();
    for (const e of found) for (const n of [e.a, e.b]) degree.set(n, (degree.get(n) ?? 0) + 1);
    const degrees = [...degree.values()];
    if (degrees.some(d => d % 2 === 1)) return `The ${name} ring is broken: it goes out but never gets all the way back.`;
    if (degrees.some(d => d > 2)) return `The ${name} is a figure of eight: it crosses itself and makes two loops, not one.`;
    if (new Set([...found].map(e => e.cable)).size < named.size) return `The ${name} ring is broken: it misses out part of the circuit.`;
    if (found.size !== named.size) return `The ${name} runs through the same cable twice.`;
  }
  return null;
}

/** Design currents: every working load drawing what its label says at 230 V, whatever the volt drop. */
function design(j: Judge) {
  const set = j.busiest();
  const run = j.run(set);
  // Judge demand before protection acts, or an undersized breaker would trip and hide the load.
  const inst = j.positioned(set);
  const { circuit: raw, v } = settle(inst, { protect: false });
  const results = deviceResults(raw, v, inst);
  const c = build(inst, { loads: false, asleep: raw.asleep });
  const draws: Array<{ from: number; to: number; amps: number }> = [];
  for (const [id, load] of raw.loads) {
    if (!results[id].working) continue;
    const forwards = v[load.a] >= v[load.b];
    const l = c.loads.get(id)!;
    draws.push({ from: forwards ? l.a : l.b, to: forwards ? l.b : l.a, amps: load.watts / load.volts });
  }
  const flow = c.net.solve(draws);
  const short = run.events.some(e => e.kind === 'bang');
  const real = [...raw.loads.keys()].filter(id => !isSmart(inst.devices[id].spec.type));
  const idle = real.length > 0 && !real.some(id => results[id].working);
  return {
    set, sound: !short && !idle,
    cableAmps: (id: string) => Math.max(0, ...[...c.cores.values()].filter(x => x.id === id).map(x => Math.abs(c.net.amps(flow, x.branch)))),
    wayAmps: (device: string, way: string) => {
      const w = c.ways.find(x => x.device === device && x.way === way);
      return w ? Math.abs(c.net.amps(flow, w.line)) : 0;
    },
    fuseAmps: (device: string) => {
      const f = c.fuses.find(x => x.device === device);
      return f ? Math.abs(c.net.amps(flow, f.branch)) : 0;
    },
  };
}

/** What protects a cable: the nearest breaker, spur fuse or plug fuse back towards the supply. */
interface Guard { node: string; rating: number; amps: number; way?: string }

function guards(j: Judge, d: ReturnType<typeof design>): Guard[] {
  const out: Guard[] = [];
  for (const { spec, state } of Object.values(j.inst.devices)) {
    for (const w of spec.props?.ways ?? []) {
      if (w.kind === 'spare') continue;
      out.push({ node: `${spec.id}.${w.id}.L`, rating: state.ratings[w.id] ?? w.rating, amps: d.wayAmps(spec.id, w.id), way: `${spec.id}.${w.id}` });
    }
  }
  for (const { spec, state } of Object.values(j.inst.devices)) {
    if (spec.type === 'fcu') for (const t of ['OUT.L', 'IN.L']) out.push({ node: `${spec.id}.${t}`, rating: state.fuse, amps: d.fuseAmps(spec.id) });
    if (spec.type === 'plug-13a') out.push({ node: `${spec.id}.L`, rating: state.fuse, amps: d.fuseAmps(spec.id) });
    if (spec.type === 'supply') out.push({ node: `${spec.id}.L`, rating: 100, amps: 0 });
  }
  return out;
}

function cableOk(j: Judge, cable: string, d = design(j), expectWay?: string): boolean {
  const spec = j.inst.cables[cable]?.spec;
  if (!spec || !d.sound) return false;
  const csa = j.inst.cables[cable].csa;
  const { c, group, same } = j.passive(d.set, { waysOpen: true, spursOpen: true });
  const inService = (node: string) => wholeCores(j.inst, cable).some(k => same(`${cable}:0:${k.id}`, node) && same(`${cable}:1:${k.id}`, node));
  const guard = guards(j, d).find(g => inService(g.node));
  if (!guard) return false;

  const needs = d.cableAmps(cable);
  const capacity = capacityFor(spec.kind, csa);
  if (guard.amps > guard.rating || needs > guard.rating || needs > capacity) return false;
  const protectedByWay = !expectWay || guard.way === expectWay || !guard.way;
  if (!protectedByWay) return false;
  if (guard.rating <= capacity) return true;

  // BS 7671 433.1.204: a ring in 2.5 mm² may sit on a 32 A breaker because the load has two ways round. Spurs off it may too.
  if (!guard.way || guard.rating > 32 || csa < 2.5) return false;
  const line = group[c.net.node(guard.node)];
  return Object.values(j.inst.cables).some(({ spec: s, csa: size }) => {
    if (size < 2.5) return false;
    const mine = (i: number) => [c.net.branches[i].a, c.net.branches[i].b].some(n => c.net.names[n].startsWith(`${s.id}~`));
    return wholeCores(j.inst, s.id).some(k => {
      const [a, b] = [`${s.id}:0:${k.id}`, `${s.id}:1:${k.id}`].map(n => c.net.node(n));
      if (group[a] !== line || group[b] !== line) return false;
      const without = c.net.groups(GOOD_JOINT, mine);
      return without[a] === without[b];
    });
  });
}

function ratingOk(j: Judge, g: Of<'rating-ok'>): boolean {
  const way = j.inst.devices[g.device]?.spec.props?.ways?.find(w => w.id === g.way);
  if (!way) return false;
  const d = design(j);
  const amps = d.wayAmps(g.device, g.way);
  const rating = j.inst.devices[g.device].state.ratings[g.way] ?? way.rating;
  if (!d.sound || amps > rating) return false;
  if (!g.circuit.length) return amps > 0;
  return g.circuit.every(cable => cableOk(j, cable, d, `${g.device}.${g.way}`));
}

function noTrip(j: Judge): boolean {
  const runs = j.everythingOn().map(set => j.run(set));
  if (runs.some(r => r.trouble)) return false;
  // Nothing tripping is no achievement on a board that powers nothing.
  const origin = ['supply', 'consumer-unit', 'battery'];
  const ids = Object.values(j.inst.devices).filter(d => !origin.includes(d.spec.type) && !isSmart(d.spec.type)).map(d => d.spec.id);
  const pool = ids.length ? ids : Object.values(j.inst.devices).filter(d => d.spec.type === 'consumer-unit').map(d => d.spec.id);
  return runs.some(r => pool.some(id => r.working.has(id)));
}

function joined(j: Judge, a: string, b: string): boolean {
  if (a === b) return false;
  const c = build(j.positioned({}), { ...UNPOWERED, waysOpen: true, switchesOpen: true });
  const [x, y] = [c.net.index.get(a), c.net.index.get(b)];
  return x !== undefined && y !== undefined && c.net.ohms(x, y) <= 0.5;
}

/** A leak bigger than this many ohms can't push a dangerous current through a person. */
const LEAK_PATH = 44_000;

/** With the switch off, is either pole of the device still joined to the supply? */
function isolatedBy(j: Judge, spec: DeviceSpec, by: DeviceSpec): Verdict {
  const p = poles(spec);
  if (!p) return { pass: false };
  const at = (t: string) => `${spec.id}.${t}`;
  let fed = false;
  for (const others of j.everythingOn([by.id])) {
    const on = j.passive({ ...others, [by.id]: true });
    if (p.line.some(t => on.c.lines.some(r => on.same(at(t), r))) && p.neutral.some(t => on.c.neutrals.some(r => on.same(at(t), r)))) fed = true;

    const c = build(j.positioned({ ...others, [by.id]: false }), { powered: false, originLinked: false });
    // Its own element joins its two poles, and everyone else's joins line to neutral, so look along bare copper first.
    const own = c.loads.get(spec.id)?.branch;
    const loads = new Set([...c.loads.values()].map(l => l.branch));
    for (const group of [c.net.groups(GOOD_JOINT, i => loads.has(i)), c.net.groups(LEAK_PATH, i => i === own)]) {
      const from = (refs: number[]) => (n: number) => refs.some(r => group[r] === group[n]);
      const fromLine = from(c.lines), fromHome = from([...c.neutrals, ...c.earths]);
      for (const pole of [...p.line, ...p.neutral].map(t => c.net.node(at(t)))) {
        if (!fromLine(pole) && !fromHome(pole)) continue;
        // The mix-up is at the switch if one of its own terminals is on the path. Otherwise the wire misses the switch altogether.
        const crossing = terminalsOf(by).map(t => `${by.id}.${t.id}`).find(t => group[c.net.node(t)] === group[pole]);
        return {
          pass: false, at: crossing ?? c.net.names[pole],
          why: `With ${nameOf(by)} off, ${fromLine(pole) ? 'the live still gets' : 'the neutral is still joined'} through to ${nameOf(spec)}.`,
        };
      }
    }
  }
  if (fed) return { pass: true };
  return { pass: false, only: true, at: at(p.line[0]), why: `${capital(nameOf(spec))} isn’t fed yet, so there is nothing for ${nameOf(by)} to switch off.` };
}

interface Verdict extends Partial<Pick<GoalResult, 'at' | 'late'>> {
  pass: boolean;
  /** What went wrong this time. Said before the level's own hint, or instead of it when `only`. */
  why?: string;
  only?: boolean;
}

function isolatedFirst(j: Judge): Verdict {
  const { report, slipped } = isolationStory(j.level, j.log);
  if (!report.complete) {
    return { pass: false, why: slipped ? 'A wire was touched before the circuit was proved dead. Isolate it fully now and it still counts, just not as a clean job.' : undefined, only: slipped };
  }
  return { pass: j.log.some(a => handsOn(j.level, a) !== null), late: slipped || undefined };
}

/** The first part changed was the guilty one. Put a wire back by hand and no part was changed at all, so nothing was wasted. */
function noWaste(j: Judge): boolean {
  const c = j.level.callOut;
  if (!c) return false;
  const first = j.log.find(a => a.t === 'accuse' && a.fault !== null);
  return first?.t === 'accuse' ? first.fault === c.guilty : !troubleStill(c.call, j.inst, c.guilty);
}

/** Mo's inspection. A swap that a polarity goal is already explaining isn't explained twice. */
function safe(j: Judge): Verdict {
  const issues = findIssues(j);
  const said = new Set(j.level.goals.flatMap(g => (g.kind === 'polarity' && !g.optional && j.inst.devices[g.device] ? swapped(j, j.inst.devices[g.device].spec).at ?? [] : [])));
  const worst = issues.find(i => i.kind !== 'swapped' || !said.has(i.at));
  if (worst) return { pass: false, why: worst.hint, only: true, at: worst.at };
  return issues.length ? { pass: false, why: 'Put live and neutral the right way round first, then Mo will come round again with the tester.', only: true, at: issues[0].at } : { pass: true };
}

function judgeGoal(j: Judge, g: Goal): Verdict {
  const device = (id: string) => j.inst.devices[id]?.spec;
  const withDevice = (id: string, f: (s: DeviceSpec) => boolean) => { const s = device(id); return { pass: !!s && f(s) }; };
  switch (g.kind) {
    case 'truth-table': { const pass = truthTable(j, g); return { pass, why: pass ? undefined : dozing(j) }; }
    case 'works': { const pass = j.everythingOn().some(set => j.run(set).working.has(g.device)); return { pass, why: pass ? undefined : dozing(j) }; }
    case 'polarity': { const right = withDevice(g.device, s => polarity(j, s)); return right.pass ? right : { ...right, ...swapped(j, device(g.device)) }; }
    case 'switch-in-line': return withDevice(g.switch, s => switchInLine(j, s));
    case 'earthed': return withDevice(g.device, s => earthed(j, s, g.maxOhms));
    case 'sleeved': return { pass: sleeved(j.inst, g.coreEnd, g.colour) };
    case 'ring': { const why = ringProblem(j, g.cables); return { pass: !why, why: why ?? undefined }; }
    case 'cable-ok': return { pass: cableOk(j, g.cable) };
    case 'rating-ok': return { pass: ratingOk(j, g) };
    case 'fuse-ok': return { pass: j.inst.devices[g.device]?.state.fuse === g.expect };
    case 'no-trip': return { pass: noTrip(j) };
    case 'isolated-first': return isolatedFirst(j);
    case 'fault-found': return { pass: j.log.filter(a => a.t === 'accuse').at(-1)?.fault === g.fault };
    case 'measure':
      return { pass: j.log.some(a => (a.t === 'measure' && a.instrument === g.instrument) || (a.t === 'prove' && g.instrument === 'proving-unit')) };
    case 'joined': return { pass: joined(j, g.a, g.b) };
    case 'isolated-by': {
      const [spec, by] = [device(g.device), device(g.switch)];
      return spec && by ? isolatedBy(j, spec, by) : { pass: false };
    }
    case 'no-waste': return { pass: noWaste(j) };
    case 'mended': { const c = j.level.callOut; return { pass: !!c && !brokenStill(c.call, j.inst, c.guilty) }; }
    case 'safe': return safe(j);
  }
}

export function checkGoals(level: WiringLevel, inst: Installation, log: Action[]): GoalResult[] {
  const j = new Judge(level, inst, log);
  return level.goals.map(g => {
    const { pass, why, only, at, late } = judgeGoal(j, g);
    return {
      id: g.id, pass,
      ...(!pass && { hint: why ? (only ? why : `${why} ${g.hint}`.trim()) : g.hint }),
      ...(at && { at }),
      ...(pass && late && { late }),
    };
  });
}
