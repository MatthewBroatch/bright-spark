import { describe, expect, test } from 'vitest';
import type { Action, Fault } from '../../shared/types';
import { engine } from '../index';
import { board, cable, dev, job, kinds, lne, load, oneWayJob, passes, powerUp, ringJob, run, way } from './kit';

const socketJob = (o: { landed?: Record<string, string>; faults?: Fault[]; kind?: 'mcb' | 'rcbo'; caseFault?: boolean; watts?: number; startsLive?: boolean; on?: boolean } = {}) => job(
  [board([way('W1', 32, o.kind ?? 'rcbo'), way('W2', 6)]), dev('s', 'socket', o.watts === 0 ? {} : { load: load(o.watts ?? 2000, { caseFault: o.caseFault }) }, { on: o.on ?? true }), dev('lamp', 'light')],
  [cable('c', lne('cu', 'W1.L', 'W1.N', 'W1.E'), o.landed ?? lne('s'), { csa: 4 }), cable('l', lne('cu', 'W2.L', 'W2.N', 'W2.E'), lne('lamp'))],
  { faults: o.faults, startsLive: o.startsLive });

describe('every kind of fault', () => {
  test('open core', () => {
    const s = run(oneWayJob({ faults: [{ id: 'f', kind: 'open-core', cable: 'drop', core: 'L' }] }));
    expect(s.devices.rose.level).toBe(0);
    expect(s.events).toEqual([]);
  });
  test('open neutral: dead lamp, live neutral terminal', () => {
    const inst = powerUp(engine.createInstallation(oneWayJob({ faults: [{ id: 'f', kind: 'open-core', cable: 'feed', core: 'N' }] })));
    expect(engine.solve(inst).devices.rose.working).toBe(false);
    expect(engine.isLive(inst, 'rose.N')).toBe(true);
  });
  test('nail through line and earth: bang names the cable, RCBO or breaker clears it', () => {
    const s = run(oneWayJob({ faults: [{ id: 'nail', kind: 'core-to-core', cable: 'feed', cores: ['L', 'E'], ohms: 0.05 }] }));
    expect(s.events[0]).toMatchObject({ kind: 'bang', cable: 'feed' });
    expect(s.events[1].kind).toBe('mcb-trip');
  });
  test('damp between line and earth: RCD only, no bang', () => {
    const s = run(oneWayJob({ faults: [{ id: 'damp', kind: 'core-to-core', cable: 'feed', cores: ['L', 'E'], ohms: 2000 }] }));
    expect(s.events).toEqual([expect.objectContaining({ kind: 'rcd-trip', leakageMa: expect.closeTo(115, 0) })]);
  });
  test('neutral to earth nail trips an RCBO only when there is load', () => {
    const faults: Fault[] = [{ id: 'n', kind: 'core-to-core', cable: 'c', cores: ['N', 'E'], ohms: 0.05 }];
    expect(kinds(run(socketJob({ faults })).events)).toEqual(['rcd-trip']);
    expect(run(socketJob({ faults, watts: 0 }), ['cu.W2']).events).toEqual([]);
  });
  test('loose terminal: heater limps, joint wastes power', () => {
    const s = run(socketJob({ faults: [{ id: 'f', kind: 'loose-terminal', terminal: 's.L', ohms: 5 }] }));
    expect(s.devices.s.volts).toBeLessThan(200);
    expect(s.devices.s.volts).toBeGreaterThan(170);
  });
  test('loose earth terminal fails the earth test', () => {
    const level = socketJob({ faults: [{ id: 'f', kind: 'loose-terminal', terminal: 's.E', ohms: 200 }] });
    level.goals = [{ id: 'e', text: '', hint: '', kind: 'earthed', device: 's' }];
    expect(passes(level)).toEqual([false]);
  });
  for (const [mode, expected] of [['open', []], ['short', ['bang', 'fuse-blown']], ['line-to-earth', ['bang', 'fuse-blown']]] as const) {
    test(`appliance in a socket: ${mode}`, () => {
      const s = run(socketJob({ faults: [{ id: 'f', kind: 'device', device: 's', mode }] }));
      expect(kinds(s.events)).toEqual(expected);
      expect(s.devices.s.working).toBe(false);
      expect(s.devices.lamp.working).toBe(true);
    });
  }
  test('a leaky appliance drops the RCD without a bang, and an insulation test finds it', () => {
    const faults: Fault[] = [{ id: 'f', kind: 'device', device: 's', mode: 'line-to-earth', ohms: 2000 }];
    expect(kinds(run(socketJob({ faults })).events)).toEqual(['rcd-trip']);
    const dead = powerUp(engine.createInstallation(socketJob({ faults })), ['cu', 'cu.W1', 'cu.W2']);
    expect(engine.measure(dead, 'insulation', 's.L', 's.E').value).toBeLessThan(1);
  });
  test('switch faults: stuck open, stuck closed', () => {
    const f = (mode: 'open' | 'short'): Fault[] => [{ id: 'f', kind: 'device', device: 'sw', mode }];
    expect(run(oneWayJob({ faults: f('open') })).devices.rose.working).toBe(false);
    expect(run(oneWayJob({ faults: f('short') }), ['sw']).devices.rose.working).toBe(true);
  });
  test('case fault: trips with an earth, live case without one', () => {
    expect(kinds(run(socketJob({ caseFault: true })).events)).toEqual(['bang', expect.stringMatching(/fuse-blown|mcb-trip/)]);
    const s = run(socketJob({ caseFault: true, landed: { L: 's.L', N: 's.N' } }));
    expect(s.events).toEqual([{ kind: 'case-live', device: 's' }]);
  });
});

describe('instruments', () => {
  const inst = powerUp(engine.createInstallation(socketJob()));
  const dead = powerUp(engine.createInstallation(socketJob()), ['cu']);
  test('voltage indicator', () => {
    expect(engine.measure(inst, 'voltage-indicator', 's.L', 's.N')).toMatchObject({ value: 226, display: '226 V', lamps: [true, true, true, true, true] });
    expect(engine.measure(inst, 'voltage-indicator', 's.N', 's.E').value).toBeLessThan(5);
    expect(engine.measure(dead, 'voltage-indicator', 's.L', 's.N')).toMatchObject({ value: 0, lamps: [false, false, false, false, false], meaning: expect.stringMatching(/prove/i) });
  });
  test('dead tests on a live circuit are a hazard', () => {
    for (const i of ['continuity', 'insulation'] as const) expect(engine.measure(inst, i, 's.L', 's.N')).toMatchObject({ value: null, hazard: expect.any(String) });
    expect(engine.measure(dead, 'continuity', 's.L', 's.N').hazard).toBeUndefined();
  });
  test('continuity: r1, open, and through a load', () => {
    expect(engine.measure(dead, 'continuity', 'c:0:L', 'c:1:L')).toMatchObject({ value: 0.05, display: '0.05 Ω' });
    expect(engine.measure(dead, 'continuity', 's.E', 'cu.W1.E').value).toBeCloseTo(0.12, 1);
    expect(engine.measure(dead, 'continuity', 's.L', 's.N').value).toBeCloseTo(26.5, 0);
    expect(engine.measure(dead, 'continuity', 's.L', 'lamp.L').value).toBeLessThan(0.3);        // joined by the busbar
    const waysOff = powerUp(engine.createInstallation(socketJob()), ['cu', 'cu.W1', 'cu.W2']);
    expect(engine.measure(waysOff, 'continuity', 's.L', 'lamp.E')).toMatchObject({ value: null, display: 'OL' });
  });
  test('insulation: sound cable, damp cable, nail', () => {
    const ir = (faults: Fault[]) => engine.measure(powerUp(engine.createInstallation(socketJob({ faults, watts: 0 })), ['cu', 'cu.W1']), 'insulation', 's.L', 's.E');
    expect(ir([])).toMatchObject({ value: 999, display: '>999 MΩ' });
    expect(ir([{ id: 'f', kind: 'core-to-core', cable: 'c', cores: ['L', 'E'], ohms: 400_000 }])).toMatchObject({ value: 0.4, meaning: expect.stringContaining('Too low') });
    expect(ir([{ id: 'f', kind: 'core-to-core', cable: 'c', cores: ['L', 'E'], ohms: 0.1 }])).toMatchObject({ display: '0.00 MΩ' });
  });
  test('clamp: one core, and the whole cable', () => {
    expect(engine.measure(inst, 'clamp', 'c:0:L', 'c:0:L').value).toBeCloseTo(8.5, 0);
    expect(engine.measure(inst, 'clamp', 's.L', 'cu.W1.L').value).toBeCloseTo(8.5, 0);
    expect(engine.measure(inst, 'clamp', 'c', 'c').value).toBe(0);
  });
  test('socket tester verdicts, including the one it cannot see', () => {
    const read = (landed: Record<string, string>) => {
      const i = powerUp(engine.createInstallation(socketJob({ landed, watts: 0, kind: 'mcb' })));
      const r = engine.measure(i, 'socket-tester', 's.L', 's.N');
      return [r.display, r.lamps];
    };
    expect(read(lne('s'))).toEqual(['CORRECT', [true, true, false]]);
    expect(read({ L: 's.L', N: 's.N' })).toEqual(['NO EARTH', [true, false, false]]);
    expect(read({ L: 's.L', E: 's.E' })).toEqual(['NO NEUTRAL', [false, true, false]]);
    expect(read({ L: 's.N', N: 's.L', E: 's.E' })).toEqual(['L-N SWAPPED', [true, false, true]]);
    expect(read({ L: 's.E', N: 's.N', E: 's.L' })).toEqual(['L-E SWAPPED', [false, true, true]]);
    expect(read({ L: 's.L', N: 's.E', E: 's.N' })).toEqual(['CORRECT', [true, true, false]]);
    expect(read({ N: 's.N', E: 's.E' })).toEqual(['NO POWER', [false, false, false]]);
  });
  test('nonsense probes are shrugged off', () => {
    for (const i of ['voltage-indicator', 'continuity', 'insulation', 'clamp', 'socket-tester', 'proving-unit'] as const) {
      expect(engine.measure(inst, i, 'nope.X', 'also:0:nope').display).toBeTruthy();
    }
    expect(engine.isLive(inst, 'nope.X')).toBe(false);
  });
});

describe('safe isolation', () => {
  const level = { ...socketJob({ startsLive: true, watts: 0 }), goals: [{ id: 'iso', text: '', hint: '', kind: 'isolated-first' as const }] };
  const off: Action = { t: 'way', device: 'cu', way: 'W1', on: false };
  const lock: Action = { t: 'lock', device: 'cu', way: 'W1' };
  const prove: Action = { t: 'prove' };
  const test_ = (a: string, b: string, value = 0): Action => ({ t: 'measure', instrument: 'voltage-indicator', a, b, value });
  const tests = [test_('s.L', 's.N'), test_('s.L', 's.E'), test_('s.N', 's.E')];
  const touch: Action = { t: 'touch', ref: 'c:1:L' };
  const good = [off, lock, prove, ...tests, prove];
  const ok = (log: Action[]) => passes(level, log)[0];
  const done = (log: Action[]) => engine.isolation(level, log).steps.filter(s => s.done).map(s => s.id);

  test('level starts live', () => expect(engine.isLive(engine.createInstallation(level), 's.L')).toBe(true));
  test('the full sequence passes', () => { expect(engine.isolation(level, good).complete).toBe(true); expect(ok([...good, touch])).toBe(true); });
  test('doing nothing does not pass', () => { expect(ok([])).toBe(false); expect(ok(good)).toBe(false); });
  test('leaving out any one step fails', () => {
    good.forEach((_, i) => expect(ok([...good.filter((__, k) => k !== i), touch])).toBe(false));
  });
  test('touching first, then doing it all, passes late', () => {
    expect(engine.checkGoals(level, engine.createInstallation(level), [touch, ...good, touch])).toEqual([{ id: 'iso', pass: true, late: true }]);
    expect(ok([touch, ...good.slice(0, -1), touch])).toBe(false);
  });
  test('isolating the wrong circuit fails', () => {
    const wrong = [{ ...off, way: 'W2' }, { ...lock, way: 'W2' }, prove, ...tests, prove, touch] as Action[];
    expect(ok(wrong)).toBe(false);
  });
  test('testing dead on a different circuit proves nothing', () => {
    expect(ok([off, lock, prove, test_('lamp.L', 'lamp.N'), test_('lamp.L', 'lamp.E'), test_('lamp.N', 'lamp.E'), prove, touch])).toBe(false);
  });
  test('a live reading does not count as dead', () => expect(done([off, lock, prove, test_('s.L', 's.N', 230)])).toEqual(['off', 'lock', 'prove-before']));
  test('switching back on undoes it', () => expect(ok([...good, { ...off, on: true } as Action, touch])).toBe(false));
  test('main switch off plus lock is accepted', () => expect(ok([{ t: 'main', device: 'cu', on: false }, ...good.slice(1), touch])).toBe(true));
});

describe('log goals and reference answers', () => {
  test('measure and fault-found', () => {
    const level = oneWayJob();
    level.goals = [{ id: 'a', text: '', hint: '', kind: 'measure', instrument: 'insulation' }, { id: 'b', text: '', hint: '', kind: 'fault-found', fault: 'nail' }];
    expect(passes(level)).toEqual([false, false]);
    expect(passes(level, [{ t: 'measure', instrument: 'insulation', a: '', b: '', value: 0 }, { t: 'accuse', fault: 'x' }, { t: 'accuse', fault: 'nail' }])).toEqual([true, true]);
    expect(passes(level, [{ t: 'accuse', fault: 'nail' }, { t: 'accuse', fault: 'x' }])[1]).toBe(false);
  });
  test('sleeving', () => {
    const level = oneWayJob();
    level.goals = [{ id: 'a', text: '', hint: '', kind: 'sleeved', coreEnd: 'drop:0:N', colour: 'brown' }];
    expect(passes(level)).toEqual([false]);
    expect(passes(level, [], i => { i.sleeves['drop:0:N'] = 'brown'; })).toEqual([true]);
    expect(passes(level, [], i => { i.sleeves['drop:1:N'] = 'brown'; })).toEqual([false]);
  });
  test('applySolution slots the work in after isolation and leaves its input alone', () => {
    const level = socketJob({ landed: {}, startsLive: true, watts: 0 });
    level.goals = [{ id: 'i', text: '', hint: '', kind: 'isolated-first' }, { id: 'w', text: '', hint: '', kind: 'works', device: 's' }];
    const m = (a: string, b: string): Action => ({ t: 'measure', instrument: 'voltage-indicator', a, b, value: 0 });
    level.solution = {
      landings: { 'c:1:L': 's.L', 'c:1:N': 's.N', 'c:1:E': 's.E' }, ratings: { 'cu.W1': 20 },
      log: [{ t: 'way', device: 'cu', way: 'W1', on: false }, { t: 'lock', device: 'cu', way: 'W1' }, { t: 'prove' }, m('c:1:L', 'c:1:N'), m('c:1:L', 'c:1:E'), m('c:1:N', 'c:1:E'), { t: 'prove' }, { t: 'way', device: 'cu', way: 'W1', on: true }],
    };
    const start = engine.createInstallation(level);
    const copy = structuredClone(start);
    const { inst, log } = engine.applySolution(level, start);
    expect(start).toEqual(copy);
    expect(inst.devices.cu.state.ratings.W1).toBe(20);
    expect(log.map(a => a.t)).toEqual(['way', 'lock', 'prove', 'measure', 'measure', 'measure', 'prove', 'touch', 'touch', 'touch', 'way', 'power-on']);
    expect(engine.checkGoals(level, inst, log).every(r => r.pass)).toBe(true);
  });
  test('"dead when off" on a lamp that never lights is not a pass', () => {
    const level = oneWayJob({ drop0: {} });
    level.goals = [{ id: 'd', text: '', hint: '', kind: 'truth-table', rows: [{ set: { sw: false }, dead: ['rose'] }] }];
    expect(passes(level)).toEqual([false]);
    expect(passes({ ...oneWayJob(), goals: level.goals })).toEqual([true]);
  });
});

describe('breakers and earthing', () => {
  const short = (curve: 'B' | 'C', metres: number, ze = 0.35) => {
    const level = job([dev('sup', 'supply', { ze }), board([way('W1', 32, 'mcb', curve)]), dev('s', 'socket')],
      [cable('c', lne('cu', 'W1.L', 'W1.N', 'W1.E'), { ...lne('s'), L: 's.E' }, { csa: 2.5, m: metres })],
      { wires: [['sup.L', 'cu.IN.L', 25], ['sup.N', 'cu.IN.N', 25], ['sup.E', 'cu.IN.E', 25]] });
    return run(level);
  };
  test('C curve needs twice the kick of B', () => {
    expect(short('B', 40).events).toContainEqual(expect.objectContaining({ kind: 'mcb-trip', reason: 'short-circuit' }));
    expect(short('C', 40).events).toContainEqual(expect.objectContaining({ kind: 'mcb-trip', reason: 'overload' }));
  });
  test('on an earth rod, a plain breaker cannot clear an earth fault and the case stays live', () => {
    const s = short('B', 5, 21);
    expect(kinds(s.events)).not.toContain('mcb-trip');
    expect(Math.abs(s.volts['s.E'])).toBeGreaterThan(50);
  });
});

test('design tables', () => {
  expect(([1, 1.5, 2.5, 4, 6, 10, 16] as const).map(engine.cableCapacity)).toEqual([16, 20, 27, 37, 47, 64, 85]);
  expect(engine.voltDrop(10, 41.3, 15)).toBeCloseTo(2.73, 2);
});
test('a big board solves quickly', () => {
  const inst = powerUp(engine.createInstallation(ringJob()));
  engine.solve(inst);
  const t = performance.now();
  for (let i = 0; i < 20; i++) engine.solve(inst);
  expect((performance.now() - t) / 20).toBeLessThan(10);
});
