/**
 * Call-outs: one circuit, several suspects, one guilty.
 *
 * Everything here asks the same question: if it had been THAT one, with everything else as it stands, what would the
 * player be seeing? `supposing` builds that installation. Clearing a suspect is comparing it with what is really there.
 */
import type {
  CallOut, CallOutApi, Clue, CoreEndRef, Goal, Installation, Instrument, Positions, Reading, TerminalRef, WiringLevel,
} from '../shared/types';
import { SWITCH_TYPES, terminalsOf } from '../shared/devices';
import { build } from './circuit';
import { cloneInstallation, createInstallation } from './installation';
import { measure } from './instruments';
import { feeds } from './isolation';
import { deviceResults, settle } from './solve';
import { causeOf, putRight, readState, same, soundInstallation, soundLevel, stateOf, troubleStill, writeState } from './trouble';

// ───────────────────────── The job ─────────────────────────

const FIRST: Goal = {
  id: 'isolated', kind: 'isolated-first', text: 'Off, locked and proved dead before hands go in',
  hint: 'Off, lock, prove, test, prove. A circuit that isn’t working can still kill you.',
};
const LAST: Goal[] = [
  { id: 'mended', kind: 'mended', text: 'What was broken is mended, not worked round', hint: 'Whatever was broken is still in there. Find it and put it right.' },
  { id: 'inspection', kind: 'safe', text: 'Safe to leave: Mo’s been round with the tester', hint: 'Nobody should get hurt by this after you’ve gone.' },
  { id: 'no-waste', kind: 'no-waste', optional: true, text: 'The first part you changed was the right one', hint: 'A good part went in the skip. Test until only one suspect is left, then mend it.' },
];

function level(call: CallOut, guilty: string): WiringLevel {
  const base = soundLevel(call), cause = causeOf(call, guilty);
  if (!cause) throw new Error(`${call.id}: no cause called ${guilty}`);
  const own = new Set(base.goals.map(g => g.kind)), ids = new Set(base.goals.map(g => g.id));
  const add = (goals: Goal[]) => goals.filter(g => !own.has(g.kind) && !ids.has(g.id));
  const troubled = cloneInstallation(soundInstallation(call));
  for (const i of stateOf(cause)) writeState(troubled, i, i.value);
  return {
    ...base, callOut: { call, guilty },
    intro: cause.says ? [...call.ring, cause.says] : call.ring,
    debrief: cause.told,
    devices: base.devices.map(d => (cause.state?.[d.id] ? { ...d, state: structuredClone(troubled.devices[d.id].state) } : d)),
    cables: base.cables.map(c => ({
      ...c, ends: c.ends.map((end, e) => {
        const landed = { ...end.landed };
        for (const core of c.cores) {
          const to = cause.landings?.[`${c.id}:${e}:${core.id}`];
          if (to === null) delete landed[core.id]; else if (to !== undefined) landed[core.id] = to;
        }
        return { ...end, landed };
      }) as typeof c.ends,
    })),
    faults: structuredClone(cause.faults ?? []),
    goals: [...add([FIRST]), ...base.goals, ...add(LAST)],
  };
}

const starts = new WeakMap<CallOut, Map<string, Installation>>();
/** The job as this cause leaves it. Shared: never write to it. */
function start(call: CallOut, id: string): Installation {
  const known = starts.get(call) ?? starts.set(call, new Map()).get(call)!;
  return known.get(id) ?? known.set(id, createInstallation(level(call, id))).get(id)!;
}

// ───────────────────────── Supposing ─────────────────────────

const everythingOn = (inst: Installation): Installation => {
  const next = cloneInstallation(inst);
  for (const { state } of Object.values(next.devices)) {
    state.on = true;
    state.boardRcdTripped = false;
    for (const w of Object.keys(state.ways)) state.ways[w] = { on: true };
  }
  return next;
};

interface Popped { ever: Set<string>; onArrival: Set<string> }
const popped = new WeakMap<CallOut, Map<string, Popped>>();
/** Fuses this cause takes with it: a shorted boiler blows the one in its spur. They come and go with the cause. */
function takesOut(call: CallOut, id: string): Popped {
  const known = popped.get(call) ?? popped.set(call, new Map()).get(call)!;
  const fuses = (inst: Installation) => new Set(settle(inst).events.flatMap(e => (e.kind === 'fuse-blown' || e.kind === 'bulb-blown' ? [e.device] : [])));
  const make = (): Popped => { const onArrival = fuses(start(call, id)); return { onArrival, ever: new Set([...onArrival, ...fuses(everythingOn(start(call, id)))]) }; };
  return known.get(id) ?? known.set(id, make()).get(id)!;
}

/** Who did it. `createInstallation` writes it down; if the note is lost, go by what is wrong. */
function culprit(call: CallOut, inst: Installation): string | undefined {
  if (causeOf(call, inst.culprit)) return inst.culprit;
  const ids = new Set(inst.faults.map(f => f.id));
  return (call.causes.find(c => c.faults?.some(f => ids.has(f.id))) ?? call.causes.find(c => troubleStill(call, inst, c.id)))?.id;
}

/** This installation had `id` been the guilty one. Whatever the player has moved, they would have moved then too. */
function supposing(call: CallOut, inst: Installation, id: string): Installation {
  const was = causeOf(call, culprit(call, inst)), now = causeOf(call, id)!;
  if (was === now) return inst;
  const sound = soundInstallation(call), next = cloneInstallation(inst);
  const all = new Set(call.causes.flatMap(c => c.faults?.map(f => f.id) ?? []));
  next.faults = [...next.faults.filter(f => !all.has(f.id)), ...(now.faults ?? [])];
  next.culprit = id;
  const at = (end: CoreEndRef) => next.landings[end] ?? null, right = (end: CoreEndRef) => sound.landings[end] ?? null;
  for (const [end, t] of Object.entries(was?.landings ?? {})) if (at(end) === t) next.landings[end] = right(end);
  for (const [end, t] of Object.entries(now.landings ?? {})) if (at(end) === right(end)) next.landings[end] = t;
  for (const i of was ? stateOf(was) : []) if (same(readState(next, i), i.value)) writeState(next, i, readState(sound, i));
  for (const i of stateOf(now)) if (same(readState(next, i), readState(sound, i))) writeState(next, i, i.value);
  const mine = takesOut(call, id);
  for (const d of was ? takesOut(call, was.id).ever : []) {
    const found = stateOf(now).some(i => i.device === d && i.key === 'blown');
    if (inst.devices[d].state.blown && !mine.ever.has(d) && !found) next.devices[d].state.blown = false;
  }
  for (const d of mine.onArrival) next.devices[d].state.blown = true;
  return next;
}

/** Nobody can see whether a fuse has gone. If this one would have taken a fuse with it at some point, allow for it either way. */
function possibly(call: CallOut, inst: Installation, id: string): Installation[] {
  const next = supposing(call, inst, id), fuses = takesOut(call, id).ever;
  if (!fuses.size || next === inst) return [next];
  return [true, false].map(blown => {
    const copy = cloneInstallation(next);
    for (const d of fuses) copy.devices[d].state.blown = blown;
    return copy;
  });
}

/**
 * A breaker that is down because of the trouble would be up if it had been something else. Put it back up, as long as
 * it would only drop again: one the player hasn't reset since they switched the kettle off tells them nothing new.
 */
function asTripped(inst: Installation): Installation {
  const downs = (i: Installation) => Object.values(i.devices).flatMap(({ spec, state }) => [
    ...(state.boardRcdTripped ? [spec.id] : []), ...Object.entries(state.ways).filter(([, w]) => w.tripped && !w.locked && !w.on).map(([w]) => `${spec.id}.${w}`)]);
  const down = downs(inst);
  if (!down.length) return inst;
  const up = cloneInstallation(inst);
  for (const { state } of Object.values(up.devices)) {
    state.boardRcdTripped = false;
    for (const [w, s] of Object.entries(state.ways)) if (s.tripped && !s.locked) state.ways[w] = { on: true };
  }
  return downs(settle(up).settled).sort().join() === down.sort().join() ? up : inst;
}

// ───────────────────────── Reading like a person ─────────────────────────

/** What somebody would say a reading was, and the number behind it. `null` = that wasn't a reading. */
export type Seen = { says: string; size?: number } | null;

export function see(instrument: Instrument, r: Reading): Seen {
  if (r.hazard) return { says: 'live' };
  const lit = r.lamps?.filter(Boolean).length ?? 0;
  switch (instrument) {
    case 'voltage-indicator':
      return r.value === null ? null : { says: !lit ? 'dark' : lit === r.lamps!.length ? 'full' : 'some', size: r.value };
    case 'continuity':
      if (r.value === null) return r.display === 'OL' ? { says: 'open', size: OPEN } : null;
      return { says: r.value < 2 ? 'joined' : r.value < 10 ? 'poor' : 'through', size: Math.max(r.value, 0.05) };
    case 'insulation':
      return r.value === null ? null : { says: r.value < 1 ? 'bad' : 'good', size: Math.max(r.value, 0.01) };
    case 'clamp':
      return r.value === null ? null : { says: r.value < 0.005 ? 'none' : 'flowing', size: r.value };
    case 'socket-tester':
      return r.display === '---' ? null : { says: r.lamps!.map(Number).join('') };
    case 'proving-unit': return null;
  }
}
const OPEN = 1e6;

/** Different at a glance. Two readings either side of a line, but nearly the same, are the same to a person. */
export function differs(instrument: Instrument, a: Seen, b: Seen): boolean {
  if (!a || !b || a.says === b.says) return false;
  if (a.size === undefined || b.size === undefined) return true;
  const [low, high] = [Math.min(a.size, b.size), Math.max(a.size, b.size)];
  if (instrument === 'voltage-indicator') return high - low >= 25;
  if (instrument === 'clamp') return high - low >= 0.02;
  return high >= 3 * low;
}

const DEAD_TESTS: Instrument[] = ['continuity', 'insulation'];

function clearedByTest(call: CallOut, inst: Installation, instrument: Instrument, a: TerminalRef, b: TerminalRef): string[] {
  const guilty = culprit(call, inst);
  if (!guilty) return [];
  const got = measure(inst, instrument, a, b);
  const seen = got.hazard ? null : see(instrument, got);
  if (!seen) return [];
  const base = DEAD_TESTS.includes(instrument) ? inst : asTripped(inst);
  return call.causes.filter(c => {
    if (c.id === guilty) return false;
    return possibly(call, base, c.id).every(there => {
      const r = measure(there, instrument, a, b);
      // No wire in the terminal: the tester stays dark, which is all the player would have seen.
      const other: Seen = instrument === 'voltage-indicator' && r.value === null ? { says: 'dark', size: 0 } : see(instrument, r);
      return differs(instrument, seen, other);
    });
  }).map(c => c.id);
}

/** What anyone in the room can tell: which things run, and which breakers have dropped. */
function look(inst: Installation): { runs: Map<string, number>; down: string } {
  const { circuit, v, settled } = settle(inst);
  const results = deviceResults(circuit, v, settled);
  const down = Object.values(settled.devices).flatMap(({ spec, state }) => [
    ...(state.boardRcdTripped ? [spec.id] : []), ...(spec.type === 'supply' && state.blown ? [spec.id] : []),
    ...Object.entries(state.ways).filter(([, w]) => w.tripped).map(([w]) => `${spec.id}.${w}`)]);
  return { runs: new Map([...circuit.loads.keys()].map(id => [id, results[id].level])), down: down.sort().join() };
}
/** Dark, struggling, or going. A bit dim needs something to compare it with, so it doesn't count. */
const going = (level: number) => (level < 0.02 ? 0 : level < 0.35 ? 1 : level < 0.5 ? 1.5 : 2);

function looksDifferent(a: ReturnType<typeof look>, b: ReturnType<typeof look>): boolean {
  return a.down !== b.down || [...a.runs].some(([id, level]) => Math.abs(going(level) - going(b.runs.get(id) ?? 0)) >= 1);
}

function clearedByLooking(call: CallOut, inst: Installation): string[] {
  const guilty = culprit(call, inst);
  if (!guilty) return [];
  const base = asTripped(inst), now = look(base);
  return call.causes.filter(c => c.id !== guilty && possibly(call, base, c.id).every(there => looksDifferent(now, look(there)))).map(c => c.id);
}

// ───────────────────────── Mending ─────────────────────────

/** Makes this one part as it should be. A sound part is already, so nothing changes. */
function mend(call: CallOut, inst: Installation, id: string): Installation {
  const cause = causeOf(call, id), next = cloneInstallation(inst), sound = soundInstallation(call);
  if (!cause) return next;
  const mine = new Set(cause.faults?.map(f => f.id));
  next.faults = next.faults.filter(f => !mine.has(f.id));
  for (const end of Object.keys(cause.landings ?? {})) next.landings[end] = sound.landings[end] ?? null;
  // A padlock stays on until the player takes it off.
  for (const i of stateOf(cause)) if (!(i.key === 'ways' && next.devices[i.device]?.state.ways[i.way]?.locked)) writeState(next, i, readState(sound, i));
  if (id === culprit(call, inst)) for (const d of takesOut(call, id).ever) next.devices[d].state.blown = soundInstallation(call).devices[d].state.blown;
  return next;
}

// ───────────────────────── The next test ─────────────────────────

const circuits = new WeakMap<CallOut, string[]>();
/** The breakers this trouble is behind. */
function waysOf(call: CallOut): string[] {
  let ways = circuits.get(call);
  if (!ways) {
    const fed = feeds(everythingOn(soundInstallation(call)));
    ways = [...new Set(call.causes.flatMap(c => {
      const [owner, way, t] = c.at.split('.');
      return t && fed.size ? [`${owner}.${way}`] : [...(fed.get(owner) ?? [])];
    }))];
    if (!ways.length) ways = [...new Set([...fed.values()].flatMap(s => [...s]))];
    circuits.set(call, ways);
  }
  return ways;
}

/** Is this place on a circuit the trouble could be on? Earth is the same everywhere. */
function onCircuit(call: CallOut): (ref: string) => boolean {
  const fed = feeds(everythingOn(soundInstallation(call))), ways = new Set(waysOf(call));
  return ref => {
    const [id, way] = ref.split(/[.:]/);
    return ref.endsWith('.E') || ways.has(`${id}.${way}`) || [...(fed.get(id) ?? [])].some(w => ways.has(w));
  };
}

/** The installation once somebody has done what a clue asks for first: moved switches and wires, and the power on or off. */
export function follow(call: CallOut, inst: Installation, clue: Pick<Clue, 'power' | 'set' | 'land'>): Installation {
  const next = cloneInstallation(inst);
  const boards = Object.values(next.devices).filter(d => d.spec.type === 'consumer-unit' || d.spec.type === 'supply');
  if (clue.power === 'on') {
    for (const { state } of boards) {
      state.on = true;
      state.boardRcdTripped = false;
      for (const w of Object.keys(state.ways)) state.ways[w] = { on: true };
    }
  } else if (!isOff(call, inst)) {
    for (const w of waysOf(call)) {
      const dot = w.indexOf('.');
      next.devices[w.slice(0, dot)].state.ways[w.slice(dot + 1)] = { on: false, locked: true };
    }
  }
  for (const [ref, on] of Object.entries(clue.set ?? {})) {
    const dot = ref.indexOf('.');
    if (next.devices[ref]) next.devices[ref].state.on = on;
    else if (dot > 0 && next.devices[ref.slice(0, dot)]) next.devices[ref.slice(0, dot)].state.ways[ref.slice(dot + 1)] = { on };
  }
  Object.assign(next.landings, clue.land);
  return clue.power === 'on' ? settle(next).settled : next;
}

function isOff(call: CallOut, inst: Installation): boolean {
  return waysOf(call).every(w => {
    const dot = w.indexOf('.'), s = inst.devices[w.slice(0, dot)].state;
    return !s.on || !s.ways[w.slice(dot + 1)]?.on;
  });
}

interface Setting { power: 'on' | 'off'; set?: Positions; land?: Clue['land'] }

/** Everything the probes could tell us with things set this way, worked out once for each suspect. */
interface View {
  index: Map<string, number>;
  v: Float64Array;
  /** Nodes solidly joined to the supply or to earth. A tester pulls anything else down to nothing. */
  firm: (n: number) => boolean;
  amps?: Map<string, number>;
  /** Dead tests only: same label = joined by no more than this. */
  steps?: Array<{ says: string; group: Int32Array }>;
}
const FIRM = 30_000;

function viewOf(inst: Installation, power: 'on' | 'off', clamp: boolean): View {
  const s = settle(inst), net = s.circuit.net;
  const held = net.groups(FIRM), home = held[0];
  const view: View = { index: net.index, v: s.v, firm: n => held[n] === home };
  if (power === 'on') {
    if (clamp) view.amps = busiest(inst, s);
    return view;
  }
  const dead = build(s.settled, { powered: false, asleep: 'all' });
  view.index = dead.net.index;
  view.v = Float64Array.from(dead.net.names, name => s.v[net.index.get(name) ?? 0]);
  view.steps = ([['joined', 1.2], ['poor', 9], ['through', 100_000], ['leaking', 1e6]] as const).map(([says, ohms]) => ({ says, group: dead.net.groups(ohms) }));
  return view;
}
function busiest(inst: Installation, { circuit, v }: ReturnType<typeof settle>): Map<string, number> {
  const out = new Map<string, number>();
  for (const [end, t] of Object.entries(inst.landings)) {
    if (!t) continue;
    const [cable, , core] = end.split(':');
    out.set(t, Math.max(out.get(t) ?? 0, Math.abs(circuit.net.amps(v, circuit.cores.get(`${cable}:${core}`)!.branch))));
  }
  return out;
}

const VOLTS_FULL = 0.85 * 230, VOLTS_ANY = 0.85 * 12;
/** A quick guess at `see(measure(...))`. The winner is checked against the real thing before anyone is told. */
function glance(view: View, instrument: Instrument, a: string, b: string): Seen {
  if (instrument === 'clamp') { const amps = view.amps?.get(a) ?? 0; return { says: amps < 0.005 ? 'none' : 'flowing', size: amps }; }
  const between = (x?: number, y?: number) => (x === undefined || y === undefined || !view.firm(x) || !view.firm(y) ? 0 : Math.abs(view.v[x] - view.v[y]));
  if (instrument === 'socket-tester') {
    const id = a.split('.')[0], [l, n, e] = [`${id}~out`, `${id}.N`, `${id}.E`].map(t => view.index.get(t));
    return { says: [between(l, n), between(l, e), between(n, e)].map(x => Number(x > 160)).join('') };
  }
  const x = view.index.get(a)!, y = view.index.get(b)!;
  if (instrument === 'voltage-indicator') {
    const volts = between(x, y);
    return { says: volts < VOLTS_ANY ? 'dark' : volts < VOLTS_FULL ? 'some' : 'full', size: volts };
  }
  if (Math.max(Math.abs(view.v[x]), Math.abs(view.v[y])) > 50 || Math.abs(view.v[x] - view.v[y]) > 1) return { says: 'live' };
  const step = view.steps!.find(s => s.group[x] === s.group[y])?.says;
  if (instrument === 'insulation') return { says: step ? 'bad' : 'good' };
  return { says: !step || step === 'leaking' ? 'open' : step };
}

const owner = (ref: string) => ref.split(/[.:]/)[0];
const endOf = (ref: string) => ref.slice(Math.max(ref.lastIndexOf('.'), ref.lastIndexOf(':')) + 1);

/** Pairs of places somebody could put two probes, with how much of a stretch it is. */
function pairs(call: CallOut, inst: Installation, instrument: Instrument, loose: string[]): Array<[string, string, number]> {
  const devices = Object.values(inst.devices).map(d => d.spec);
  if (instrument === 'socket-tester') return devices.filter(d => d.type === 'socket').map(d => [`${d.id}.L`, `${d.id}.L`, 0]);
  const landed = new Set(Object.values(inst.landings));
  const all = devices.flatMap(d => terminalsOf(d).filter(t => !t.id.startsWith('IN.') || d.type !== 'consumer-unit').map(t => `${d.id}.${t.id}`));
  if (instrument === 'clamp') return all.filter(t => landed.has(t)).map(t => [t, t, 0]);
  // An empty terminal tells nobody anything, except where a suspect may have left it empty.
  const sound = soundInstallation(call), used = new Set(Object.values(sound.landings));
  const points = [...all.filter(t => landed.has(t) || used.has(t)), ...loose];
  const joined = new Set<string>();
  for (const [id, { spec }] of Object.entries(inst.cables)) for (const c of spec.cores) {
    const [x, y] = [0, 1].map(e => [`${id}:${e}:${c.id}`, inst.landings[`${id}:${e}:${c.id}`]].find(r => r && points.includes(r)));
    if (x && y) joined.add(`${x} ${y}`).add(`${y} ${x}`);
  }
  const out: Array<[string, string, number]> = [];
  points.forEach((a, i) => {
    for (const b of points.slice(i + 1)) {
      // At a board, the same place means the same breaker.
      const here = owner(a) === owner(b) && (inst.devices[owner(a)]?.spec.type !== 'consumer-unit' || a.split('.')[1] === b.split('.')[1]);
      const roles = [endOf(a), endOf(b)].sort().join(''), alike = endOf(a) === endOf(b);
      // The first pairs anyone learns. Live to earth before live to neutral: with only the breaker off, neutral still reaches earth at the origin.
      const usual = roles === 'EL' || alike ? 0 : roles === 'LN' ? 0.04 : roles === 'EN' ? 0.05 : 0.15;
      // Live on one side of a spur to neutral on the other: true enough, but nobody would think of it.
      const askew = a.includes('.IN.') !== b.includes('.IN.') && !alike ? 0.4 : 0;
      const stretch = (a.includes(':') ? 0.1 : 0) + usual + askew;
      if (here) out.push([a, b, stretch]);
      else if (instrument === 'continuity') out.push([a, b, (joined.has(`${a} ${b}`) ? 0.05 : alike ? 0.3 : 0.8) + stretch]);
      else out.push([a, b, 0.8 + stretch]);
    }
  });
  return out;
}

/** The best test with things set one way, or null if nothing there tells any two of them apart. */
function bestWith(call: CallOut, inst: Installation, suspects: string[], guilty: string, setting: Setting, powerNow: 'on' | 'off'): { clue: Clue; score: number; average: number } | null {
  const { power } = setting;
  const instruments = call.instruments.filter(i => i !== 'proving-unit' && DEAD_TESTS.includes(i) === (power === 'off'));
  if (!instruments.length) return null;
  // "Put it back" means where that suspect would have had them find it.
  const home = (id: string) => ({ ...setting, land: Object.fromEntries(Object.entries(setting.land ?? {}).map(([end, t]) => [end, t && start(call, id).landings[end]])) });
  const worlds = suspects.map(id => follow(call, supposing(call, inst, id), home(id)));
  // Only loose ends that would be loose whoever did it: pointing at any other would give the game away.
  const loose = Object.keys(inst.landings).filter(end => worlds.every(w => !w.landings[end]));
  const views = worlds.map(w => viewOf(w, power, instruments.includes('clamp')));
  const me = suspects.indexOf(guilty);
  const near = placesOf(call, suspects), circuit = onCircuit(call);
  const astray = (ref: string) => (circuit(ref) ? (near.has(owner(ref)) ? 0 : 0.04) : 0.5);
  const found: Array<{ clue: Clue; score: number; average: number; shape: string }> = [];
  for (const instrument of instruments) {
    for (const [a, b, stretch] of pairs(call, worlds[me], instrument, loose)) {
      const seen = views.map(view => glance(view, instrument, a, b));
      if (seen.every(s => s!.says === seen[0]!.says)) continue;
      if (power === 'off' && seen.some(s => s!.says === 'live')) continue;
      // Suppose each in turn did it: how many would be left after this?
      const left = seen.map(x => seen.filter(y => !differs(instrument, x, y)).length);
      if (left[me] === suspects.length) continue;
      // Finding a break by what comes round through somebody's lamp is clever, not clear. Across the lamp itself it's plain.
      const across = owner(a) === owner(b) && endOf(a) !== 'E' && endOf(b) !== 'E';
      const roundabout = power === 'off' && !across && seen.some(s => s!.says === 'through') ? 0.3 : 0;
      // A meter that hunts for touches is the right one for live to earth, and the wrong one for following a wire along.
      const toEarth = (endOf(a) === 'E') !== (endOf(b) === 'E');
      const tool = instrument === 'clamp' ? 0.3 : instrument === 'continuity' && toEarth ? 0.03 : instrument === 'insulation' && !toEarth ? 0.1
        // A live tester wants one probe on the way home. Across a switch it only means something if the lamp is good.
        : instrument === 'voltage-indicator' && !/^[NE]$/.test(endOf(b)) && !/^[NE]$/.test(endOf(a)) ? 0.25 : 0;
      const average = left.reduce((s, n) => s + n, 0) / suspects.length;
      found.push({
        clue: { instrument, a, b, ...setting }, average, score: average + stretch + roundabout + tool + Math.max(astray(a), astray(b)) + (power === powerNow ? 0 : 0.2),
        shape: `${instrument} ${seen.map(s => s!.says).join()}`,
      });
    }
  }
  found.sort((x, y) => x.score - y.score);
  // The glance can be wrong. Check with the real tester, and if it was, don't trust its like again.
  const wrong = new Map<string, number>();
  for (const { clue, score, average, shape } of found) {
    if ((wrong.get(shape) ?? 0) >= 3) continue;
    const cleared = clearedByTest(call, worlds[me], clue.instrument, clue.a, clue.b);
    if (cleared.some(id => suspects.includes(id))) return { clue, score, average };
    wrong.set(shape, (wrong.get(shape) ?? 0) + 1);
  }
  return null;
}

/** Ways to set things up for a test, the least bother first. Each step is tried only if the one before told us nothing. */
function* settings(call: CallOut, inst: Installation, suspects: string[], guilty: string): Generator<Setting[]> {
  const here = start(call, guilty);
  // Wires the player has off, and where they came from.
  const moved = Object.entries(inst.landings).filter(([end, t]) => t !== here.landings[end] && !inst.cables[end.split(':')[0]].spec.ends[Number(end.split(':')[1]) as 0 | 1].locked);
  const undone = (all: boolean) => Object.fromEntries(moved.filter(([end, t]) => (all || !t) && !(troubleEnds(call, guilty).has(end) && t)).map(([end]) => [end, here.landings[end]]));
  const back = undone(false);
  const tidy = Object.keys(back).length ? { land: back } : {};
  yield [{ power: 'on', ...tidy }, { power: 'off' }];

  const devices = Object.values(inst.devices).map(d => d.spec);
  const boards = devices.filter(d => d.type === 'consumer-unit' && inst.devices[d.id].state.on).map(d => d.id);
  const mainOff = Object.fromEntries(boards.map(id => [id, false]));
  const now = (id: string) => inst.devices[id].state.on;
  const switches = devices.filter(d => SWITCH_TYPES.includes(d.type)).map(d => d.id);
  const change = (set: Positions) => Object.fromEntries(Object.entries(set).filter(([id, on]) => on !== now(id)));
  const flips: Positions[] = [
    ...switches.map(id => ({ [id]: !now(id) })),
    ...(switches.length <= 4 ? combos(switches) : [true, false].map(on => Object.fromEntries(switches.map(id => [id, on])))).map(change).filter(s => Object.keys(s).length > 1),
  ];
  if (boards.length) yield [{ power: 'off', set: mainOff }];
  yield flips.slice(0, switches.length).flatMap((set): Setting[] => [{ power: 'on', set, ...tidy }, { power: 'off', set }]);
  yield flips.slice(switches.length).flatMap((set): Setting[] => [{ power: 'on', set, ...tidy }, { power: 'off', set }]);
  if (boards.length) yield flips.map((set): Setting => ({ power: 'off', set: { ...set, ...mainOff } }));

  if (Object.keys(back).length) yield [{ power: 'off', land: back }];
  const everything = undone(true);
  if (Object.keys(everything).length > Object.keys(back).length) yield [{ power: 'on', land: everything }, { power: 'off', land: everything }];

  // Nothing for it but to take a wire off: one end, then both, cable by cable.
  const free = (cable: string, e: 0 | 1, core: string) => { const end = `${cable}:${e}:${core}`; return !inst.cables[cable].spec.ends[e].locked && here.landings[end] ? [end] : []; };
  const cables = cablesOf(call, inst, suspects);
  const cores = cables.flatMap(id => inst.cables[id].spec.cores.map(c => [free(id, 0, c.id), free(id, 1, c.id)]));
  const off = (ends: string[]): Setting[] => (ends.length ? [{ power: 'off', land: { ...everything, ...Object.fromEntries(ends.map(e => [e, null])) } }] : []);
  yield cores.flatMap(([a, b]) => [...off(a), ...off(b)]);
  yield cores.flatMap(([a, b]) => (a.length && b.length ? off([...a, ...b]) : []));
  yield cables.flatMap(id => off(inst.cables[id].spec.cores.flatMap(c => [...free(id, 0, c.id), ...free(id, 1, c.id)])));
}
const troubleEnds = (call: CallOut, id: string) => new Set(Object.keys(causeOf(call, id)?.landings ?? {}));
const combos = (ids: string[]): Positions[] => Array.from({ length: 1 << ids.length }, (_, bits) => Object.fromEntries(ids.map((id, i) => [id, !((bits >> i) & 1)])));

/** The accessories a suspect is, or is wired to. */
function placesOf(call: CallOut, suspects: string[]): Set<string> {
  const at = suspects.map(id => owner(causeOf(call, id)!.at));
  return new Set(at.flatMap(id => [id, ...Object.entries(soundInstallation(call).landings).filter(([end, t]) => t && owner(end) === id).map(([, t]) => owner(t!))]));
}

/** The cables a suspect is, or is on the end of. */
function cablesOf(call: CallOut, inst: Installation, suspects: string[]): string[] {
  const out = new Set<string>();
  for (const id of suspects) {
    const c = causeOf(call, id)!;
    for (const f of c.faults ?? []) if ('cable' in f) out.add(f.cable);
  }
  for (const id of suspects) {
    const c = causeOf(call, id)!;
    for (const end of Object.keys(c.landings ?? {})) out.add(owner(end));
  }
  const places = placesOf(call, suspects);
  for (const [end, t] of Object.entries(soundInstallation(call).landings)) if (t && places.has(owner(t))) out.add(owner(end));
  return [...out].filter(id => inst.cables[id]);
}

function nextTest(call: CallOut, inst: Installation, left: string[]): Clue | null {
  const guilty = culprit(call, inst);
  if (!guilty || putRight(call, inst, guilty)) return null;
  // Cross off the wrong one and the hints still have to get there, so the guilty one is always in the running.
  const suspects = [...new Set([...left, guilty])].filter(id => causeOf(call, id));
  if (suspects.length < 2) return null;
  const powerNow = isOff(call, inst) ? 'off' : 'on';
  for (const step of settings(call, inst, suspects, guilty)) {
    let best: { clue: Clue; score: number } | null = null;
    for (const setting of step) {
      const found = bestWith(call, inst, suspects, guilty, setting, powerNow);
      if (found && (!best || found.score < best.score)) best = found;
      // Settles it whoever did it. There are many ways to take a wire off, so don't try them all.
      if (setting.land && found && found.average < 1.01) break;
    }
    if (best) return best.clue;
  }
  return null;
}

/** Flicking switches and looking is free, so do all of that first. Then count tests. */
export function hunt(call: CallOut, guilty: string): { looked: string[]; clues: Clue[]; left: string[] } {
  let inst = settle(start(call, guilty)).settled;
  let left = call.causes.map(c => c.id);
  const cross = (ids: string[]) => { left = left.filter(id => !ids.includes(id)); };
  const switches = Object.values(inst.devices).filter(d => SWITCH_TYPES.includes(d.spec.type)).map(d => d.spec.id).slice(0, 4);
  cross(clearedByLooking(call, inst));
  for (const set of combos(switches)) cross(clearedByLooking(call, follow(call, inst, { power: 'on', set })));
  const looked = left;
  const clues: Clue[] = [];
  while (left.length > 1 && clues.length < 20) {
    const clue = nextTest(call, inst, left);
    if (!clue) break;
    clues.push(clue);
    inst = follow(call, inst, clue);
    const before = left.length;
    cross(clearedByTest(call, inst, clue.instrument, clue.a, clue.b));
    if (left.length === before) break;
  }
  return { looked, clues, left };
}

export const callouts: CallOutApi = {
  level, mend, clearedByTest, clearedByLooking, nextTest,
  par: (call, guilty) => hunt(call, guilty).clues.length,
};
