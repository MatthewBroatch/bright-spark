/** The switch with electronics inside. It needs a live and a neutral of its own, or it never wakes up. */
import { describe, expect, it } from 'vitest';
import type { Action, Installation, SafetyIssue, WiringLevel } from '../../shared/types';
import { engine } from '../index';
import { board, cable, dev, job, kinds, lne, powerUp, run, way } from './kit';
import { smartJob } from './smart';

type Moves = Record<string, string | null>;
const level = smartJob(), two = smartJob({ neighbour: true });
const start = engine.createInstallation(level);
const move = (inst: Installation, moves: Moves) => {
  for (const end of Object.keys(moves)) expect(inst.landings, end).toHaveProperty(end);
  return { ...inst, landings: { ...inst.landings, ...moves } };
};
const answer = (moves: Moves = {}, l: WiringLevel = level) => move(engine.applySolution(l, engine.createInstallation(l)).inst, moves);
const at = (inst: Installation, on: boolean) => engine.solve(powerUp(inst, on ? [] : ['sw']));
const lit = (inst: Installation, on = true) => at(inst, on).devices.rose.working;
const awake = (inst: Installation, on = true) => at(inst, on).devices.sw.working;
const judged = (inst: Installation, l: WiringLevel = level) => Object.fromEntries(engine.checkGoals(l, inst, engine.applySolution(l, engine.createInstallation(l)).log).map(g => [g.id, g]));
const failing = (inst: Installation, l: WiringLevel = level) => Object.values(judged(inst, l)).filter(g => !g.pass).map(g => g.id);
const inspect = (inst: Installation, l: WiringLevel = level) => engine.inspect(l, inst);
const has = (inst: Installation, kind: SafetyIssue['kind'], l: WiringLevel = level) => inspect(inst, l).find(i => i.kind === kind);

const gone: Moves = { 'old:0:L': null, 'old:0:N': null, 'old:0:E': null, 'old:1:L': null, 'old:1:N': null, 'old:1:E': null };

describe('a smart switch', () => {
  it('is dead on two wires: no light, nothing trips', () => {
    for (const on of [true, false]) {
      const s = at(start, on);
      expect(s.events).toEqual([]);
      expect([s.devices.sw.working, s.devices.rose.working, s.devices.rose.level]).toEqual([false, false, 0]);
    }
    expect(failing(start)).toEqual(expect.arrayContaining(['table', 'in-line', 'switch-way-round']));
  });
  it('wakes on live and neutral, whatever its rocker says, and sips about a watt', () => {
    for (const on of [true, false]) {
      expect([awake(answer(), on), lit(answer(), on)]).toEqual([true, on]);
      expect(at(answer(), on).devices.sw.watts).toBeCloseTo(1, 1);
    }
  });
  it('sleeps when the breaker is off', () => {
    const s = engine.solve(powerUp(answer(), ['cu.W1']));
    expect([s.devices.sw.working, s.devices.rose.working]).toEqual([false, false]);
  });
  it('does not touch the installation it is given', () => {
    const inst = powerUp(answer()), before = structuredClone(inst);
    engine.solve(inst);
    expect(inst).toEqual(before);
  });
  it('never wakes with live on its way out: that wire is dead until it switches', () => {
    const wrong = answer({ 'new:1:B': 'sw.OUT', 'new:1:G': 'sw.L' });
    for (const on of [true, false]) expect([awake(wrong, on), lit(wrong, on), at(wrong, on).events]).toEqual([false, false, []]);
    expect(failing(wrong)).toEqual(expect.arrayContaining(['table', 'in-line']));
  });
  it('settles when its neutral is its own way out', () => {
    // black and grey on L at the rose: the lamp carries its neutral, until it switches on and feeds itself live at both ends
    const wrong = answer({ 'new:0:K': 'rose.SL' });
    for (const on of [true, false]) {
      const s = at(wrong, on);
      expect(s.events).toEqual([]);
      expect(s).toEqual(at(wrong, on));
      expect(s.devices.rose.working).toBe(false);
    }
    expect(awake(wrong)).toBe(false);
    expect(failing(wrong)).toContain('inspection');
  });
  it('can sip its watt home through the lamp, which is no neutral: the lamp stays dark and the inspection says so', () => {
    const wrong = answer({ 'new:0:K': 'rose.SL', 'new:0:G': null });
    for (const on of [true, false]) expect([awake(wrong, on), lit(wrong, on), at(wrong, on).devices.rose.level < 0.02]).toEqual([true, false, true]);
    expect(has(wrong, 'half-fed')!.at).toBe('sw.N');
    expect(failing(wrong)).toEqual(expect.arrayContaining(['table', 'inspection', 'switch-way-round']));
  });
  it('settles when two of them hold each other up', () => {
    const l = job(
      [board([way('W1', 6)]), dev('a', 'switch-smart'), dev('b', 'switch-smart'), dev('lamp', 'light')],
      [cable('f', lne('cu', 'W1.L', 'W1.N', 'W1.E'), lne('a')), cable('m', { L: 'a.OUT', N: 'a.N', E: 'a.E' }, lne('b')), cable('d', { L: 'b.OUT', N: 'b.N', E: 'b.E' }, lne('lamp'))],
    );
    expect(['a', 'b', 'lamp'].map(id => run(l).devices[id].working)).toEqual([true, true, true]);
    expect(['a', 'b', 'lamp'].map(id => run(l, ['a']).devices[id].working)).toEqual([true, false, false]);
  });
  it('bangs when it wakes up into a short, instead of dozing off', () => {
    const wrong = answer({ 'new:0:G': 'rose.N' });
    expect(kinds(at(wrong, false).events)).toEqual([]);
    expect(kinds(at(wrong, true).events)).toEqual(['bang', 'mcb-trip']);
    expect(failing(wrong)).toEqual(expect.arrayContaining(['quiet', 'table']));
  });
  it('welds shut, or dies, when it is faulty', () => {
    const faulty = (mode: 'open' | 'short' | 'line-to-earth') => ({ ...answer(), faults: [{ id: 'f', kind: 'device' as const, device: 'sw', mode, says: '' }] }) as unknown as Installation;
    expect([lit(faulty('short'), false), at(faulty('short'), true).events]).toEqual([true, []]);
    expect([lit(faulty('open')), awake(faulty('open'))]).toEqual([false, false]);
    expect(kinds(at(faulty('line-to-earth'), false).events)).toContain('bang');
  });
  it('reads as an open switch to a tester with the power off, and its electronics spoil an insulation test', () => {
    const dead = powerUp(answer(), ['cu', 'cu.W1']);
    expect(engine.measure(dead, 'continuity', 'sw.L', 'sw.OUT').display).not.toMatch(/^0\./);
    expect(engine.measure(dead, 'insulation', 'sw.L', 'sw.N').value).toBeLessThan(1);
  });
});

describe('good ways to wire it', () => {
  it('the reference answer passes, and has nothing to inspect', () => {
    expect(failing(answer())).toEqual([]);
    expect(inspect(answer())).toEqual([]);
    expect(failing(answer({}, two), two)).toEqual([]);
  });
  const perms = [['B', 'K', 'G'], ['B', 'G', 'K'], ['K', 'B', 'G'], ['K', 'G', 'B'], ['G', 'B', 'K'], ['G', 'K', 'B']];
  it.each(perms)('%s live, %s neutral, %s out', (l, n, o) => {
    const inst = answer({ [`new:0:${l}`]: 'rose.LOOP', [`new:0:${n}`]: 'rose.N', [`new:0:${o}`]: 'rose.SL', [`new:1:${l}`]: 'sw.L', [`new:1:${n}`]: 'sw.N', [`new:1:${o}`]: 'sw.OUT' });
    expect(failing(inst)).toEqual([]);
  });
  it('keeping the old drop and bringing only the neutral in the new cable', () => {
    const inst = move(start, { 'new:0:K': 'rose.N', 'new:1:K': 'sw.N' });
    expect(failing(inst)).toEqual([]);
  });
});

describe('why the light won’t come on', () => {
  it.each<[string, Moves, RegExp]>([
    ['nothing on N', { 'new:0:K': null, 'new:1:K': null }, /^The smart switch is asleep, because its N isn’t joined to neutral\. HINT$/],
    ['live on the way out', { 'new:1:B': 'sw.OUT', 'new:1:G': 'sw.L' }, /^The smart switch is asleep, because its L has no live\. HINT$/],
    ['awake, and the lamp’s own wire is off', { 'new:0:G': null }, /^HINT$/],
    ['a trip is its own story', { 'new:0:G': 'rose.N' }, /^HINT$/],
  ])('%s', (_, moves, says) => expect(judged(answer(moves)).table.hint).toMatch(says));
  it('says so on arrival', () => expect(judged(start).table.hint).toMatch(/its N isn’t joined to neutral/));
});

describe('what the inspection says', () => {
  it('no neutral: looks dead, and is not', () => {
    const i = has(answer({ 'new:0:K': null, 'new:1:K': null }), 'half-fed')!;
    expect(i.at).toBe('sw.N');
    expect(i.hint).toMatch(/switch/);
  });
  it.each<[string, Moves, SafetyIssue['kind'], string]>([
    ['old drop left on Loop at the rose', { 'old:0:L': 'rose.LOOP' }, 'live-end', 'old:1:L'],
    ['old drop left on L at the switch', { 'old:1:L': 'sw.L' }, 'live-end', 'old:0:L'],
    ['the old bare wire landed as a second live', { 'old:0:E': 'rose.LOOP', 'old:1:E': 'sw.L' }, 'live-end', 'old:0:E'],
    ['the new bare wire as the neutral, black as the earth', { 'new:0:E': 'rose.N', 'new:1:E': 'sw.N', 'new:0:K': 'rose.E', 'new:1:K': 'sw.E' }, 'earth-return', 'new:0:E'],
    ['old drop left on the way out', { 'old:1:N': 'sw.OUT' }, 'live-end', 'old:0:N'],
    ['old drop left on neutral', { 'old:0:N': 'rose.N' }, 'loose-neutral', 'old:1:N'],
    ['grey not landed at the rose', { 'new:0:G': null }, 'live-end', 'new:0:G'],
    ['neutral borrowed from the earth at the rose', { 'new:0:K': 'rose.E' }, 'earth-return', 'rose.E'],
    ['neutral borrowed from the earth at the switch', { 'new:1:K': 'sw.E', 'new:0:K': 'rose.E', 'new:1:E': 'sw.N' }, 'earth-return', 'rose.E'],
    ['live and neutral swapped at the switch', { 'new:1:B': 'sw.N', 'new:1:K': 'sw.L' }, 'swapped', 'sw.L'],
  ])('%s', (_, moves, kind, where) => {
    const inst = answer(moves);
    expect(has(inst, kind)?.at, JSON.stringify(inspect(inst))).toBe(where);
    expect(failing(inst)).toContain('inspection');
  });
  it('swapped live and neutral: awake and still wrong', () => {
    const inst = answer({ 'new:1:B': 'sw.N', 'new:1:K': 'sw.L' });
    expect(awake(inst, false)).toBe(true);
    expect(failing(inst)).toEqual(expect.arrayContaining(['switch-way-round', 'in-line']));
    expect(judged(inst)['switch-way-round'].hint).toMatch(/swapped at the switch|swapped at the smart switch/);
  });
  it('a neutral borrowed from the next circuit: too small a sip to trip anything, so the inspection has to see it', () => {
    const inst = answer({ 'new:0:K': 'sock.N' }, two);
    expect(at(inst, true).events).toEqual([]);
    expect(lit(inst)).toBe(true);
    const i = has(inst, 'wrong-breaker', two)!;
    expect(i.hint).toMatch(/“W1”.*“W2”/);
    expect(failing(inst, two)).toContain('inspection');
  });
  it('one plain sentence each', () => {
    for (const moves of [{ 'new:0:K': null, 'new:1:K': null }, { 'new:0:K': 'rose.E' }, { 'new:0:K': 'sock.N' }] as Moves[]) {
      for (const { hint } of inspect(answer(moves, two), two)) expect(hint).toMatch(/^[A-Z“][^.!?—]{30,170}\.$/);
    }
  });
});

describe('proving it dead', () => {
  const m = (a: string, b: string): Action => ({ t: 'measure', instrument: 'voltage-indicator', a, b, value: 0 });
  const left = (log: Action[]) => engine.isolation(level, log).steps.filter(s => !s.done).map(s => s.id);
  const locked: Action[] = [{ t: 'way', device: 'cu', way: 'W1', on: false }, { t: 'lock', device: 'cu', way: 'W1' }, { t: 'prove' }];
  it('takes L and earth at the switch, but not its N, which has never had a wire in it', () => {
    expect(left([...locked, m('sw.L', 'sw.N'), m('sw.L', 'sw.E'), m('rose.N', 'sw.E')])).toEqual(['dead-ln', 'prove-after']);
    expect(left([...locked, m('sw.OUT', 'rose.N'), m('sw.L', 'sw.E'), m('rose.N', 'sw.E')])).toEqual(['prove-after']);
  });
  it('takes its N once a black or grey has been moved', () => {
    const slip: Action[] = [{ t: 'touch', ref: 'new:1:K' }, ...locked];
    expect(left([...slip, m('sw.L', 'sw.N'), m('sw.L', 'sw.E'), m('sw.N', 'sw.E')])).toEqual(['prove-after']);
  });
});

it('the old drop off at both ends is nobody’s problem', () => expect(inspect(move(answer(), gone))).toEqual([]));
