/** Small builders so each test reads like a job sheet. */
import type { Action, CableSpec, CoreSpec, Csa, DeviceSpec, DeviceState, DeviceType, Fault, Goal, Installation, LoadSpec, SimEvent, WaySpec, WiringLevel } from '../../shared/types';
import { engine } from '../index';

const te: CoreSpec[] = [{ id: 'L', colour: 'brown' }, { id: 'N', colour: 'blue' }, { id: 'E', colour: 'bare' }];
const tce: CoreSpec[] = [{ id: 'B', colour: 'brown' }, { id: 'K', colour: 'black' }, { id: 'G', colour: 'grey' }, { id: 'E', colour: 'bare' }];

type Ends = [Record<string, string>, Record<string, string>];
export function cable(id: string, from: Record<string, string>, to: Record<string, string>, o: { csa?: Csa; m?: number; kind?: CableSpec['kind'] } = {}): CableSpec {
  const kind = o.kind ?? 'twin-earth';
  const ends: Ends = [from, to];
  const [a, b] = ends.map(landed => ({ x: 0, y: 0, angle: 0, landed }));
  return { id, kind, csa: o.csa ?? 1.5, lengthM: o.m ?? 10, cores: kind === 'three-core-earth' ? tce : te, ends: [a, b] };
}
/** Shorthand landings: lne('rose', 'LOOP') → { L: 'rose.LOOP', N: 'rose.N', E: 'rose.E' } */
export const lne = (dev: string, l = 'L', n = 'N', e = 'E') => ({ L: `${dev}.${l}`, N: `${dev}.${n}`, E: `${dev}.${e}` });

export const dev = (id: string, type: DeviceType, props?: DeviceSpec['props'], state?: Partial<DeviceState>): DeviceSpec => ({ id, type, x: 0, y: 0, props, state });
export const way = (id: string, rating: number, kind: WaySpec['kind'] = 'mcb', curve: 'B' | 'C' = 'B'): WaySpec => ({ id, label: id, kind, rating, curve });
export const board = (ways: WaySpec[], more: DeviceSpec['props'] = {}) => dev('cu', 'consumer-unit', { ways, ...more });
export const load = (watts: number, more: Partial<LoadSpec> = {}): LoadSpec => ({ name: 'thing', art: 'kettle', watts, ...more });

export type LooseGoal = Goal extends infer G ? (G extends Goal ? Omit<G, 'id' | 'text' | 'hint'> & { id?: string } : never) : never;

export function job(devices: DeviceSpec[], cables: CableSpec[] = [], more: { goals?: LooseGoal[]; faults?: Fault[]; wires?: Array<[string, string, Csa?]>; startsLive?: boolean } = {}): WiringLevel {
  return {
    id: 'test', kind: 'wiring', chapter: '', title: '', address: '', learn: '', intro: [], debrief: '', unlocks: [], pay: 0,
    board: { w: 1200, h: 760, scene: 'plaster-wall' }, devices, cables, faults: more.faults, startsLive: more.startsLive,
    wires: more.wires?.map(([from, to, csa], i) => ({ id: `w${i}`, from, to, colour: 'bench-red', csa: csa ?? 1.5, lengthM: 0.5 })),
    goals: (more.goals ?? []).map((g, i) => ({ id: `g${i}`, text: '', hint: 'HINT', ...g }) as Goal),
    hints: [], solution: {},
  };
}

/** Switch on everything, or everything except what is named. */
export function powerUp(inst: Installation, off: string[] = []): Installation {
  const next = structuredClone(inst);
  for (const [id, d] of Object.entries(next.devices)) {
    d.state.on = !off.includes(id);
    for (const w of Object.keys(d.state.ways)) d.state.ways[w] = { on: !off.includes(`${id}.${w}`) };
  }
  return next;
}
export const run = (level: WiringLevel, off: string[] = []) => engine.solve(powerUp(engine.createInstallation(level), off));
export const kinds = (events: SimEvent[]) => events.map(e => e.kind);

/** Pass or fail for each goal in turn, judged on the level exactly as drawn. */
export function judge(level: WiringLevel, log: Action[] = [], tweak?: (i: Installation) => void) {
  const inst = engine.createInstallation(level);
  tweak?.(inst);
  return engine.checkGoals(level, inst, log);
}
export const passes = (level: WiringLevel, log: Action[] = [], tweak?: (i: Installation) => void) => judge(level, log, tweak).map(r => r.pass);

// ── Stock circuits ──

export const lightGoals: LooseGoal[] = [
  { kind: 'truth-table', rows: [{ set: { sw: true }, working: ['rose'] }, { set: { sw: false }, dead: ['rose'] }] },
  { kind: 'switch-in-line', switch: 'sw' },
  { kind: 'earthed', device: 'sw' },
  { kind: 'polarity', device: 'rose' },
  { kind: 'no-trip' },
];
/** One rose, one switch. Override either cable's landings to make a mistake. */
export function oneWayJob(o: { feed1?: Record<string, string>; drop0?: Record<string, string>; drop1?: Record<string, string>; kind?: 'mcb' | 'rcbo'; faults?: Fault[]; metal?: boolean } = {}) {
  return job(
    [board([way('W1', 6, o.kind ?? 'rcbo')]), dev('rose', 'ceiling-rose'), dev('sw', 'switch-1way', { metalPlate: o.metal })],
    [
      cable('feed', lne('cu', 'W1.L', 'W1.N', 'W1.E'), o.feed1 ?? lne('rose', 'LOOP'), { m: 12 }),
      cable('drop', o.drop0 ?? { L: 'rose.LOOP', N: 'rose.SL', E: 'rose.E' }, o.drop1 ?? { L: 'sw.COM', N: 'sw.L1', E: 'sw.E' }, { m: 4 }),
    ],
    { goals: lightGoals, faults: o.faults },
  );
}

const cuW1 = lne('cu', 'W1.L', 'W1.N', 'W1.E');
export function ringJob(o: { cables?: Partial<Record<'r1' | 'r2' | 'r3' | 'r4', [Record<string, string>, Record<string, string>]>>; faults?: Fault[]; loads?: number[]; rating?: number; csa?: Csa; extra?: CableSpec[]; extraDevices?: DeviceSpec[] } = {}) {
  const legs = {
    r1: [cuW1, lne('s1')], r2: [lne('s1'), lne('s2')], r3: [lne('s2'), lne('s3')], r4: [lne('s3'), cuW1], ...o.cables,
  } as Record<string, Ends>;
  const l = o.loads ?? [2000, 2000, 2000];
  return job(
    [board([way('W1', o.rating ?? 32, 'rcbo')]), ...[1, 2, 3].map((n, i) => dev(`s${n}`, 'socket', l[i] ? { load: load(l[i]) } : {})), ...(o.extraDevices ?? [])],
    [...Object.entries(legs).map(([id, [a, b]]) => cable(id, a, b, { csa: o.csa ?? 2.5 })), ...(o.extra ?? [])],
    { faults: o.faults, goals: [
      { kind: 'ring', cables: ['r1', 'r2', 'r3', 'r4'] },
      { kind: 'cable-ok', cable: 'r2' },
      { kind: 'rating-ok', device: 'cu', way: 'W1', circuit: ['r1', 'r2', 'r3', 'r4'] },
      { kind: 'no-trip' },
    ] },
  );
}
