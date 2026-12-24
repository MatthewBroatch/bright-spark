/** Judges what the wiring DOES. Nothing here ever looks at the level's reference answer. */
import type { Action, CoreEndRef, DeviceSpec, Goal, GoalResult, Installation, Positions, SimEvent, WiringLevel } from '../shared/types';
import { build, earthTerminal, isMultiway, isSwitch, poles, switchedTerminals, type BuildOptions, type Circuit } from './circuit';
import { cloneInstallation } from './installation';
import { isolation } from './isolation';
import { deviceResults, settle, type Settled } from './solve';
import { capacityFor } from './tables';

const DARK = 0.02;
const GOOD_JOINT = 5;                 // ohms: above this a "connection" isn't one
const TROUBLE: SimEvent['kind'][] = ['mcb-trip', 'rcd-trip', 'fuse-blown', 'main-fuse-blown', 'bang', 'bulb-blown'];
const UNPOWERED: BuildOptions = { powered: false, originLinked: false, loads: false };

interface Run extends Settled { trouble: boolean; working: Set<string>; level: (id: string) => number }

class Judge {
  private runs = new Map<string, Run>();
  private multiways: string[];
  constructor(readonly level: WiringLevel, readonly inst: Installation, readonly log: Action[]) {
    this.multiways = Object.values(inst.devices).filter(d => isMultiway(d.spec.type)).map(d => d.spec.id);
  }

  /** The player's wiring with everything switched on, padlocks off, trips reset, then `set` applied. */
  positioned(set: Positions): Installation {
    const inst = cloneInstallation(this.inst);
    for (const { spec, state } of Object.values(inst.devices)) {
      state.on = true;
      state.boardRcdTripped = false;
      state.blown = state.blown && spec.state?.blown === true;     // blown today: judge the wiring, not the bang
      for (const w of Object.keys(state.ways)) state.ways[w] = { on: true };
    }
    for (const [ref, on] of Object.entries(set)) {
      const device = inst.devices[ref];
      const dot = ref.indexOf('.');
      if (device) device.state.on = on;
      else if (dot > 0) {
        const way = inst.devices[ref.slice(0, dot)]?.state.ways[ref.slice(dot + 1)];
        if (way) way.on = on;
      }
    }
    return inst;
  }

  run(set: Positions = {}): Run {
    const key = JSON.stringify(Object.entries(set).sort());
    let run = this.runs.get(key);
    if (!run) {
      const s = settle(this.positioned(set));
      const results = deviceResults(s.circuit, s.v, s.settled);
      const batteryShort = s.circuit.batteries.some(b => Math.abs(s.circuit.net.amps(s.v, b.branch)) > 20);
      run = {
        ...s,
        trouble: batteryShort || s.events.some(e => TROUBLE.includes(e.kind)),
        working: new Set(Object.keys(results).filter(id => results[id].working)),
        level: id => results[id]?.level ?? 0,
      };
      this.runs.set(key, run);
    }
    return run;
  }

  /** Every combination of the named switches (capped, since each one is a full solve). */
  combos(ids: string[]): Positions[] {
    const few = ids.slice(0, 6);
    return Array.from({ length: 1 << few.length }, (_, bits) => Object.fromEntries(few.map((id, i) => [id, !((bits >> i) & 1)])));
  }

  /** "Everything on" has several versions once two-way switches are involved. */
  everythingOn(except: string[] = []): Positions[] { return this.combos(this.multiways.filter(id => !except.includes(id))); }

  busiest(): Positions {
    return this.everythingOn().reduce((a, b) => (this.run(b).working.size > this.run(a).working.size ? b : a));
  }

  passive(set: Positions, options: BuildOptions = {}): { c: Circuit; group: Int32Array; same: (a: string | number, b: string | number) => boolean } {
    const c = build(this.positioned(set), { ...UNPOWERED, ...options });
    const group = c.net.groups(GOOD_JOINT);
    const id = (x: string | number) => (typeof x === 'number' ? x : c.net.index.get(x));
    return {
      c, group,
      same: (a, b) => {
        const [i, j] = [id(a), id(b)];
        return i !== undefined && j !== undefined && group[i] === group[j];
      },
    };
  }
}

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

function polarity(j: Judge, spec: DeviceSpec): boolean {
  const isBulb = spec.type === 'bulb-lv' || spec.type === 'resistor';
  if (isBulb) return j.everythingOn().some(set => j.run(set).working.has(spec.id));
  const p = poles(spec);
  if (!p) return false;
  let connected = false;
  for (const set of j.everythingOn()) {
    const { c, same } = j.passive(set);
    const on = (t: string, refs: number[]) => refs.some(r => same(`${spec.id}.${t}`, r));
    const line = [...p.line, ...(spec.type === 'ceiling-rose' ? ['LOOP'] : [])];
    if (line.some(t => on(t, c.neutrals) || on(t, c.earths))) return false;
    if (p.neutral.some(t => on(t, c.lines) || on(t, c.earths))) return false;
    if (p.line.every(t => on(t, c.lines)) && p.neutral.every(t => on(t, c.neutrals))) connected = true;
  }
  return connected;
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
    const differs = [...on].some(id => !off.has(id)) || [...off].some(id => !on.has(id));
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
  if (!way?.size) return 'No line from the board reaches the ring.';

  const legs = ([['L', 'line'], ['N', 'neutral'], ['E', 'earth']] as const).map(([t, name]) => ({ name, ...reach(at(`${way.w}.${t}`)) }));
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
  const raw = build(inst);
  const v = raw.net.solve();
  const results = deviceResults(raw, v, inst);
  const c = build(inst, { loads: false });
  const draws: Array<{ from: number; to: number; amps: number }> = [];
  for (const [id, load] of raw.loads) {
    if (!results[id].working) continue;
    const forwards = v[load.a] >= v[load.b];
    const l = c.loads.get(id)!;
    draws.push({ from: forwards ? l.a : l.b, to: forwards ? l.b : l.a, amps: load.watts / load.volts });
  }
  const flow = c.net.solve(draws);
  const short = run.events.some(e => e.kind === 'bang');
  const idle = raw.loads.size > 0 && !draws.length;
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
  const ids = Object.values(j.inst.devices).filter(d => !origin.includes(d.spec.type)).map(d => d.spec.id);
  const pool = ids.length ? ids : Object.values(j.inst.devices).filter(d => d.spec.type === 'consumer-unit').map(d => d.spec.id);
  return runs.some(r => pool.some(id => r.working.has(id)));
}

function joined(j: Judge, a: string, b: string): boolean {
  if (a === b) return false;
  const c = build(j.positioned({}), { ...UNPOWERED, waysOpen: true, switchesOpen: true });
  const [x, y] = [c.net.index.get(a), c.net.index.get(b)];
  return x !== undefined && y !== undefined && c.net.ohms(x, y) <= 0.5;
}

function judgeGoal(j: Judge, g: Goal): { pass: boolean; why?: string } {
  const device = (id: string) => j.inst.devices[id]?.spec;
  const withDevice = (id: string, f: (s: DeviceSpec) => boolean) => { const s = device(id); return { pass: !!s && f(s) }; };
  switch (g.kind) {
    case 'truth-table': return { pass: truthTable(j, g) };
    case 'works': return { pass: j.everythingOn().some(set => j.run(set).working.has(g.device)) };
    case 'polarity': return withDevice(g.device, s => polarity(j, s));
    case 'switch-in-line': return withDevice(g.switch, s => switchInLine(j, s));
    case 'earthed': return withDevice(g.device, s => earthed(j, s, g.maxOhms));
    case 'sleeved': return { pass: sleeved(j.inst, g.coreEnd, g.colour) };
    case 'ring': { const why = ringProblem(j, g.cables); return { pass: !why, why: why ?? undefined }; }
    case 'cable-ok': return { pass: cableOk(j, g.cable) };
    case 'rating-ok': return { pass: ratingOk(j, g) };
    case 'fuse-ok': return { pass: j.inst.devices[g.device]?.state.fuse === g.expect };
    case 'no-trip': return { pass: noTrip(j) };
    case 'isolated-first': return { pass: j.log.some(a => a.t === 'touch') && isolation(j.level, j.log).complete };
    case 'fault-found': return { pass: j.log.filter(a => a.t === 'accuse').at(-1)?.fault === g.fault };
    case 'measure':
      return { pass: j.log.some(a => (a.t === 'measure' && a.instrument === g.instrument) || (a.t === 'prove' && g.instrument === 'proving-unit')) };
    case 'joined': return { pass: joined(j, g.a, g.b) };
  }
}

export function checkGoals(level: WiringLevel, inst: Installation, log: Action[]): GoalResult[] {
  const j = new Judge(level, inst, log);
  return level.goals.map(g => {
    const { pass, why } = judgeGoal(j, g);
    return pass ? { id: g.id, pass } : { id: g.id, pass, hint: why ? `${why} ${g.hint}`.trim() : g.hint };
  });
}
