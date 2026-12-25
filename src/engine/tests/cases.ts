/** Stand-in call-outs, so the engine's half can be proved without the real cases. */
import type { CallOut, Cause, Instrument } from '../../shared/types';
import { board, cable, dev, job, lne, load, ringJob, way, type LooseGoal } from './kit';

const ALL: Instrument[] = ['voltage-indicator', 'continuity', 'insulation', 'proving-unit'];
const base = { address: '', client: 'nan', learn: '', ring: [], realLife: '', pay: 100 };
const cu = lne('cu', 'W1.L', 'W1.N', 'W1.E');
type Short = Omit<Cause, 'name' | 'mend' | 'cost' | 'told'>;
const cause = (c: Short): Cause => ({ name: c.id, mend: 'Mend it', cost: 10, told: '', ...c });
const cased = (id: string, level: ReturnType<typeof job>, causes: Short[], instruments = ALL): CallOut => ({
  ...base, id, title: id, instruments, causes: causes.map(cause),
  circuit: { board: level.board, devices: level.devices, cables: level.cables, wires: level.wires, goals: level.goals },
});

const works = (...ids: string[]): LooseGoal[] => ids.map(device => ({ kind: 'works', device }));

/** Kettle and toaster on one RCBO, one after the other. It trips. */
export const kettle = cased('kettle', job(
  [board([way('W1', 20, 'rcbo')]), dev('s1', 'socket', { load: load(900, { name: 'toaster' }) }, { on: true }), dev('s2', 'socket', { load: load(2800) }, { on: true }), dev('s3', 'socket', { load: load(100, { name: 'lamp' }) }, { on: true })],
  [cable('a', cu, lne('s1'), { csa: 2.5 }), cable('b', lne('s1'), lne('s2'), { csa: 2.5 }), cable('c', lne('s2'), lne('s3'), { csa: 2.5 })],
  { goals: [...works('s1', 's2', 's3'), { kind: 'no-trip' }] },
), [
  { id: 'kettle', at: 's2', faults: [{ id: 'k', kind: 'device', device: 's2', mode: 'line-to-earth' }] },
  { id: 'toaster', at: 's1', faults: [{ id: 't', kind: 'device', device: 's1', mode: 'line-to-earth' }] },
  { id: 'nail', at: 'b', faults: [{ id: 'n', kind: 'core-to-core', cable: 'b', cores: ['L', 'E'], ohms: 0.1 }] },
  { id: 'damp', at: 'c', faults: [{ id: 'd', kind: 'core-to-core', cable: 'c', cores: ['L', 'E'], ohms: 2000 }] },
  { id: 'neutral', at: 'a', faults: [{ id: 'o', kind: 'open-core', cable: 'a', core: 'N' }] },
  { id: 'ne', at: 's3', faults: [{ id: 'x', kind: 'core-to-core', cable: 'c', cores: ['N', 'E'], ohms: 0.1 }] },
]);

/** Boiler on a fused spur. It won't start. */
export const boiler = cased('boiler', job(
  [board([way('W1', 20, 'rcbo'), way('W2', 6, 'rcbo')]), dev('spur', 'fcu', { fuse: 3 }, { on: true }), dev('boiler', 'appliance', { load: load(150, { name: 'boiler' }) }), dev('hall', 'light')],
  [cable('a', cu, { L: 'spur.IN.L', N: 'spur.IN.N', E: 'spur.E' }, { csa: 2.5 }), cable('b', { L: 'spur.OUT.L', N: 'spur.OUT.N', E: 'spur.E' }, lne('boiler')), cable('h', lne('cu', 'W2.L', 'W2.N', 'W2.E'), lne('hall'))],
  { goals: [...works('boiler', 'hall'), { kind: 'fuse-ok', device: 'spur', expect: 3 }, { kind: 'no-trip' }] },
), [
  { id: 'fuse', at: 'spur', state: { spur: { blown: true } } },
  { id: 'spur', at: 'spur', faults: [{ id: 's', kind: 'device', device: 'spur', mode: 'open' }] },
  { id: 'shorted', at: 'boiler', faults: [{ id: 'b', kind: 'device', device: 'boiler', mode: 'short' }] },
  { id: 'dead', at: 'boiler', faults: [{ id: 'd', kind: 'device', device: 'boiler', mode: 'open' }] },
  { id: 'neutral', at: 'a', faults: [{ id: 'n', kind: 'open-core', cable: 'a', core: 'N' }] },
  { id: 'fallen', at: 'boiler', landings: { 'b:1:L': null } },
]);

/** Landing light with a switch top and bottom. It only works sometimes. */
export const landing = cased('landing', job(
  [board([way('W1', 6, 'rcbo')]), dev('bottom', 'switch-2way'), dev('top', 'switch-2way'), dev('lamp', 'ceiling-rose')],
  [
    cable('feed', cu, lne('lamp', 'LOOP')),
    cable('down', { L: 'lamp.LOOP', N: 'lamp.SL', E: 'lamp.E' }, { L: 'bottom.COM', N: 'top.COM', E: 'bottom.E' }),
    cable('strap', { B: 'bottom.L1', K: 'bottom.L2', E: 'bottom.E' }, { B: 'top.L1', K: 'top.L2', E: 'top.E' }, { kind: 'three-core-earth' }),
  ],
  { goals: [
    { kind: 'truth-table', rows: [[false, false, true], [true, true, true], [true, false, false], [false, true, false]].map(([b, t, on]) => ({ set: { bottom: b, top: t }, ...(on ? { working: ['lamp'] } : { dead: ['lamp'] }) })) },
    { kind: 'no-trip' },
  ] },
), [
  { id: 'strapper', at: 'top', landings: { 'strap:1:K': null } },
  { id: 'crossed', at: 'bottom', landings: { 'strap:0:B': 'bottom.COM', 'down:1:L': 'bottom.L1' } },
  { id: 'lamp', at: 'lamp', faults: [{ id: 'l', kind: 'device', device: 'lamp', mode: 'open' }] },
  { id: 'switch', at: 'top', faults: [{ id: 't', kind: 'device', device: 'top', mode: 'open' }] },
  { id: 'snapped', at: 'strap', faults: [{ id: 's', kind: 'open-core', cable: 'strap', core: 'B' }] },
]);

const ringed = ringJob({ loads: [2000, 100, 100] });
/** A ring. Two suspects show only once a wire comes off. */
export const ring = cased('ring', { ...ringed, devices: ringed.devices.map(d => (d.type === 'socket' ? { ...d, state: { on: true } } : d)), goals: [...ringed.goals, { id: 'heater', text: '', hint: '', kind: 'works', device: 's1' }] }, [
  { id: 'gap-2', at: 'r2', faults: [{ id: 'g2', kind: 'open-core', cable: 'r2', core: 'L' }] },
  { id: 'gap-3', at: 'r3', faults: [{ id: 'g3', kind: 'open-core', cable: 'r3', core: 'L' }] },
  { id: 'nail-2', at: 'r2', faults: [{ id: 'n2', kind: 'core-to-core', cable: 'r2', cores: ['L', 'E'], ohms: 0.1 }] },
  { id: 'nail-3', at: 'r3', faults: [{ id: 'n3', kind: 'core-to-core', cable: 'r3', cores: ['L', 'E'], ohms: 0.1 }] },
  { id: 'heater', at: 's1', faults: [{ id: 'h', kind: 'device', device: 's1', mode: 'open' }] },
  { id: 'loose', at: 's2.N', landings: { 'r2:1:N': null } },
]);
export const cases = [kettle, boiler, landing, ring];
