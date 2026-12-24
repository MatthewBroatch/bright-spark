/** Wiring that works and would still hurt somebody. Every case here once passed with full marks. */
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { Action, Goal, Installation, SafetyIssue, WiringLevel } from '../../shared/types';
import { engine } from '../index';
import { board, cable, dev, job, kinds, lne, load, oneWayJob, powerUp, way } from './kit';

const wiring = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');
const level = (id: string) => wiring.find(l => l.id === id)!;
/** The reference answer with some core ends moved. */
function answer(id: string, moved: Record<string, string | null> = {}): Installation {
  const l = level(id);
  const { inst } = engine.applySolution(l, engine.createInstallation(l));
  for (const end of Object.keys(moved)) expect(inst.landings, end).toHaveProperty(end);
  return { ...inst, landings: { ...inst.landings, ...moved } };
}
const inspect = (id: string, moved?: Record<string, string | null>) => engine.inspect(level(id), answer(id, moved));
const has = (issues: SafetyIssue[], kind: SafetyIssue['kind'], at?: string) => issues.some(i => i.kind === kind && (!at || i.at === at));
const ask = (l: WiringLevel, inst: Installation, goal: Record<string, unknown>, log: Action[] = []) =>
  engine.checkGoals({ ...l, goals: [{ id: 'x', text: '', hint: 'HINT', ...goal } as Goal] }, inst, log)[0];

describe('inspect: live metal and missing earths (B1)', () => {
  it('The Board: the sockets’ earth on a live terminal makes the kettle live', () => {
    const issues = inspect('the-board', { 'power:0:E': 'cu.W2.L' });
    expect(issues[0]).toMatchObject({ kind: 'live-metal', at: 'sock.E' });
    expect(issues[0].volts).toBeGreaterThan(200);
    expect(issues[0].hint).toMatch(/kettle/);
  });
  it('The Board: the sockets’ earth left off', () => {
    const issues = inspect('the-board', { 'power:0:E': null });
    expect(issues.map(i => [i.kind, i.at])).toEqual([['no-earth', 'sock.E']]);
    expect(issues[0].hint).toMatch(/kettle|socket/);
  });
  it.each(['cu.IN.L', 'cu.W1.L', 'cu.W2.L', 'meter.L'])('The Board: the lights’ earth on %s', t =>
    expect(has(inspect('the-board', { 'lights:0:E': t }), 'live-metal', 'hall.E')).toBe(true));
  it.each(['rose.LOOP', 'rose.SL'])('The Big Switch-On: the switch drop’s earth on %s', t =>
    expect(has(inspect('switch-on', { 'drop:0:E': t }), 'live-metal', 'sw.E')).toBe(true));
  it('finds metal that is only live in one position of a switch', () => {
    // Earth on L1: live when the switch is on. Checked against the switch being off too.
    const l = oneWayJob({ drop0: { L: 'rose.LOOP', N: 'rose.SL', E: 'rose.SL' } });
    const i = engine.createInstallation(l);
    expect(Math.abs(engine.solve(powerUp(i, ['sw'])).volts['sw.E'])).toBeLessThan(50);
    expect(has(engine.inspect(l, i), 'live-metal', 'sw.E')).toBe(true);
  });
  it('an earth borrowed from the neutral, or through a switch, is no earth', () => {
    const viaN = oneWayJob({ kind: 'mcb', feed1: { L: 'rose.LOOP', N: 'rose.N' } });
    viaN.wires = [{ id: 'link', from: 'rose.N', to: 'rose.E', colour: 'green-yellow', csa: 1.5 }];
    expect(has(engine.inspect(viaN, engine.createInstallation(viaN)), 'no-earth', 'rose.E')).toBe(true);
    const viaSwitch = job([board([way('W1', 16)]), dev('sw', 'switch-1way'), dev('heater', 'appliance', { load: load(1000) })], [
      cable('a', lne('cu', 'W1.L', 'W1.N', 'W1.E'), { E: 'sw.COM', L: 'heater.L', N: 'heater.N' }),
      cable('b', { E: 'sw.L1' }, { E: 'heater.E' }),
    ]);
    expect(has(engine.inspect(viaSwitch, engine.createInstallation(viaSwitch)), 'no-earth', 'heater.E')).toBe(true);
  });
  it('a missing main earth condemns the board first', () => {
    const issues = inspect('the-board', { 'main:1:E': null });
    expect(issues[0]).toMatchObject({ kind: 'no-earth', at: 'cu.IN.E' });
    expect(issues.length).toBeGreaterThan(1);
  });
  it('double insulated loads need no earth, but their socket does', () => {
    const cuW1 = lne('cu', 'W1.L', 'W1.N', 'W1.E');
    const make = (type: 'appliance' | 'socket', classI: boolean) => {
      const l = job([board([way('W1', 16)]), dev('x', type, { load: load(100, { classI }) })], [cable('c', cuW1, { L: 'x.L', N: 'x.N' })]);
      return engine.inspect(l, engine.createInstallation(l)).filter(i => i.kind === 'no-earth').length;
    };
    expect([make('appliance', false), make('appliance', true), make('socket', false)]).toEqual([0, 1, 1]);
  });
  it('a trip somewhere else does not hide a live case', () => {
    // Crossed neutrals trip both RCBOs, so everything is dead by the time Mo looks. The case is still one reset from live.
    const issues = inspect('the-board', { 'lights:0:N': 'cu.W2.N', 'power:0:N': 'cu.W1.N', 'power:0:E': 'cu.W2.L' });
    expect(has(issues, 'live-metal', 'sock.E')).toBe(true);
  });
});

describe('inspect: bare live ends (B3)', () => {
  it.each([['c2:0:L', 's1.L', 'c2:1:L'], ['c2:1:L', 's2.L', 'c2:0:L']])('the damaged cable left on at %s', (end, t, bare) => {
    const issues = inspect('nail-in-the-wall', { [end]: t });
    expect(has(issues, 'live-end', bare)).toBe(true);
    expect(issues[0].hint).toMatch(/brown/);
  });
  it('a loose neutral past a lamp is live through the lamp', () => {
    const l = oneWayJob({ feed1: { L: 'rose.LOOP', E: 'rose.E' } });
    l.cables.push(cable('stub', { N: 'rose.N' }, {}));
    expect(has(engine.inspect(l, engine.createInstallation(l)), 'live-end', 'stub:1:N')).toBe(true);
  });
  it('a dead, disconnected cable is nobody’s problem', () => expect(inspect('nail-in-the-wall')).toEqual([]));
});

describe('inspect: good work and battery jobs come back clean', () => {
  it.each(wiring.map(l => [l.id]))('%s', id => expect(inspect(id)).toEqual([]));
  it('bench jobs are never inspected', () => {
    for (const l of wiring.filter(x => x.devices.some(d => d.type === 'battery'))) expect(engine.inspect(l, engine.createInstallation(l))).toEqual([]);
  });
  it('says one plain sentence, names something, and has no em dash', () => {
    for (const l of wiring) for (const i of engine.inspect(l, engine.createInstallation(l))) {
      expect(i.hint, i.hint).toMatch(/^[A-Z“][^.!?]{30,170}\.$/);
      expect(i.hint).not.toMatch(/—|undefined|NaN/);
    }
  });
  it('copes with a dozen switches', () => {
    const n = 12;
    const l = job([board([way('W1', 6)]), ...Array.from({ length: n }, (_, i) => dev(`s${i}`, 'switch-2way'))],
      Array.from({ length: n }, (_, i) => cable(`c${i}`, i ? { L: `s${i - 1}.L1`, N: `s${i - 1}.L2`, E: `s${i - 1}.E` } : lne('cu', 'W1.L', 'W1.N', 'W1.E'), { L: `s${i}.COM`, E: `s${i}.E` })));
    const start = performance.now();
    engine.inspect(l, engine.createInstallation(l));
    expect(performance.now() - start).toBeLessThan(1500);
  });
});

describe('the safe goal', () => {
  it('passes the good answer and fails with the worst issue', () => {
    const l = level('the-board');
    expect(ask(l, answer('the-board'), { kind: 'safe' })).toEqual({ id: 'x', pass: true });
    const bad = answer('the-board', { 'power:0:E': 'cu.W2.L', 'lights:0:E': null });
    const worst = engine.inspect(l, bad)[0];
    expect(worst.kind).toBe('live-metal');
    expect(ask(l, bad, { kind: 'safe' })).toEqual({ id: 'x', pass: false, hint: worst.hint, at: worst.at });
  });
});

describe('isolated-by (B2, B3)', () => {
  const cases: Array<[string, string, string, Record<string, string>, string]> = [
    ['spur', 'boiler', 'fcu', { 'tail:0:L': 'fcu.IN.L' }, 'fcu.IN.L'],
    ['spur', 'boiler', 'fcu', { 'tail:0:N': 'fcu.IN.N' }, 'fcu.IN.N'],
    ['spur', 'boiler', 'fcu', { 'tail:0:L': 'fcu.IN.L', 'tail:0:N': 'fcu.IN.N' }, 'fcu.IN.L'],
    ['spur', 'boiler', 'fcu', { 'spur:1:N': 'fcu.OUT.N' }, 'fcu.OUT.N'],
    ['shower-power', 'shower', 'iso', { 'c2:0:L': 'iso.IN.L' }, 'iso.IN.L'],
    ['shower-power', 'shower', 'iso', { 'c1:1:N': 'iso.OUT.N' }, 'iso.OUT.N'],
    ['switch-on', 'tree', 'fcu', { 'outside:0:L': 'fcu.IN.L' }, 'fcu.IN.L'],
    ['switch-on', 'tree', 'fcu', { 'outside:0:N': 'fcu.IN.N' }, 'fcu.IN.N'],
  ];
  it.each(cases)('%s: %s with %s off, after %o', (id, device, sw, moved, at) => {
    expect(ask(level(id), answer(id), { kind: 'isolated-by', device, switch: sw })).toEqual({ id: 'x', pass: true });
    const r = ask(level(id), answer(id, moved), { kind: 'isolated-by', device, switch: sw });
    expect(r).toMatchObject({ pass: false, at });
    expect(r.hint).toMatch(/HINT$/);
  });
  it('is not passed by a device that was never connected, and does not claim something still reaches it', () => {
    const r = ask(level('spur'), engine.createInstallation(level('spur')), { kind: 'isolated-by', device: 'boiler', switch: 'fcu' });
    expect(r).toEqual({ id: 'x', pass: false, at: 'boiler.L', hint: 'The boiler isn’t fed yet, so there is nothing for the fused spur to switch off.' });
  });
  it('a single pole switch does not isolate', () =>
    expect(ask(level('one-way'), answer('one-way'), { kind: 'isolated-by', device: 'rose', switch: 'sw' }).pass).toBe(false));
});

const tests = (at: string): Action[] => ([['L', 'N'], ['L', 'E'], ['N', 'E']] as const).map(([a, b]): Action => ({ t: 'measure', instrument: 'voltage-indicator', a: `${at}.${a}`, b: `${at}.${b}`, value: 0 }));
const offAndLock = (w: string): Action[] => [{ t: 'way', device: 'cu', way: w, on: false }, { t: 'lock', device: 'cu', way: w }];
const full = (w: string, at: string): Action[] => [...offAndLock(w), { t: 'prove' }, ...tests(at), { t: 'prove' }];
const touch = (ref: string): Action => ({ t: 'touch', ref });
const done = (id: string, log: Action[]) => engine.isolation(level(id), log).steps.filter(s => s.done).map(s => s.id);

describe('a slip before isolating (S29)', () => {
  const jobs: Array<[string, string, string]> = [['nail-in-the-wall', 's1', 'c2:0:L'], ['dead-certain', 'old', 'feed:1:L']];
  const safe = (id: string, log: Action[]) => ask(level(id), answer(id), { kind: 'isolated-first' }, log);
  it.each(jobs)('%s: isolating properly afterwards passes, late', (id, at, ref) => {
    const log = [touch(ref), ...full('W1', at), touch(ref), { t: 'power-on' } as Action];
    expect(safe(id, log)).toMatchObject({ pass: true, late: true });
    expect(engine.isolation(level(id), log).complete).toBe(true);
  });
  it.each(jobs)('%s: isolating first is still a clean pass', (id, at, ref) =>
    expect(safe(id, [...full('W1', at), touch(ref), { t: 'power-on' }])).toEqual({ id: 'x', pass: true }));
  it.each(jobs)('%s: the checklist ticks again after the slip, one step at a time', (id, at, ref) => {
    const log = [touch(ref), ...full('W1', at)];
    expect(log.map((_, i) => done(id, log.slice(0, i + 1)).length)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
  it('without a full isolation it fails, and says what happened', () => {
    const r = safe('dead-certain', [touch('feed:1:L'), ...offAndLock('W1'), { t: 'prove' }]);
    expect(r.pass).toBe(false);
    expect(r.hint).toMatch(/before/i);
    expect(r.hint).toMatch(/now/i);
  });
  it('proof from before the slip does not count: the breaker stays off, the testing starts again', () => {
    const log = [...offAndLock('W1'), { t: 'prove' } as Action, ...tests('old'), touch('feed:1:L')];
    expect(done('dead-certain', log)).toEqual(['off', 'lock']);
    expect(safe('dead-certain', [...log, { t: 'prove' }]).pass).toBe(false);
    expect(safe('dead-certain', [...log, { t: 'prove' }, ...tests('old'), { t: 'prove' }])).toMatchObject({ pass: true, late: true });
  });
  it('a shock counts as a slip too', () =>
    expect(safe('dead-certain', [{ t: 'shock', at: 'old.L' }, ...full('W1', 'old'), touch('feed:1:L')])).toMatchObject({ pass: true, late: true }));
  it('isolating the wrong breaker afterwards does not rescue it', () =>
    expect(safe('dead-certain', [touch('feed:1:L'), ...full('W2', 'old')]).pass).toBe(false));
});

describe('only the circuit being worked on counts (S7)', () => {
  it.each(['W2', 'W3'])('Dead Certain: switching off and locking %s ticks nothing', w => {
    expect(done('dead-certain', offAndLock(w))).toEqual([]);
    expect(done('dead-certain', full(w, 'old'))).toEqual(['prove-before']);
  });
  it('the right one ticks, whatever happened to the wrong one first', () =>
    expect(done('dead-certain', [...offAndLock('W2'), ...offAndLock('W1')])).toEqual(['off', 'lock']));
  it('dead tests on another breaker’s terminals at the board prove nothing', () => {
    expect(done('dead-certain', [...offAndLock('W1'), { t: 'prove' }, ...tests('cu.W2')])).toEqual(['off', 'lock', 'prove-before']);
    expect(done('dead-certain', [...offAndLock('W1'), { t: 'prove' }, ...tests('cu.W1')])).toHaveLength(6);
  });
  it('with the main switch off, the board is dead as a whole', () =>
    expect(done('dead-certain', [{ t: 'main', device: 'cu', on: false }, { t: 'lock', device: 'cu', way: 'main' }, { t: 'prove' }, ...tests('cu.W2')])).toHaveLength(6));
  it('the main switch covers every circuit', () =>
    expect(done('dead-certain', [{ t: 'main', device: 'cu', on: false }, { t: 'lock', device: 'cu', way: 'main' }])).toEqual(['off', 'lock']));
});

describe('an earth on a live terminal', () => {
  it('nothing trips when the far end only meets a case: there is no way round', () => {
    const s = engine.solve(powerUp(answer('the-board', { 'power:0:E': 'cu.W2.L' })));
    expect(kinds(s.events)).toEqual(['case-live']);
  });
});
