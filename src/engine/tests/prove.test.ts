import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { Action, Installation, WiringLevel } from '../../shared/types';
import { engine } from '..';

const level = content.levels.find(l => l.id === 'dead-certain') as WiringLevel;
const m = (a: string, b: string, value: number): Action => ({ t: 'measure', instrument: 'voltage-indicator', a, b, value });
const three = (d: string) => [m(`${d}.L`, `${d}.N`, 0), m(`${d}.L`, `${d}.E`, 0), m(`${d}.N`, `${d}.E`, 0)];
const off = (w: string): Action[] => [{ t: 'way', device: 'cu', way: w, on: false }, { t: 'lock', device: 'cu', way: w }];
const all = ['W1', 'W2', 'W3'].flatMap(off), P: Action = { t: 'prove' }, live = m('old.L', 'old.N', 230);
const left = (log: Action[]) => engine.isolation(level, log).steps.filter(s => !s.done).map(s => s.id);

describe('what counts as proving it dead', () => {
  it('takes a reading on something live as proof the tester works', () => {
    expect(left([live, ...all, ...three('old')])).toEqual(['prove-after']);
    expect(left([live, ...all, ...three('old'), P])).toEqual([]);
  });
  it('does not take a test of a socket that is not wired to anything', () => {
    expect(left([...all, P, ...three('new'), P])).toEqual(['dead-ln', 'dead-le', 'dead-ne', 'prove-after']);
    expect(left([...all, P, m('old.L', 'old.N', 0), m('old.L', 'new.E', 0), m('old.N', 'old.E', 0)])).toContain('dead-le');
  });
  it('lets the earth probe sit on the board’s own earth bar', () => {
    expect(left([...all, P, m('old.L', 'old.N', 0), m('old.L', 'cu.IN.E', 0), m('old.N', 'cu.IN.E', 0), P])).toEqual([]);
  });
  it('still wants it locked off first', () => {
    expect(left([P, { t: 'main', device: 'cu', on: false }, ...three('old'), ...all, P])).toEqual(['dead-ln', 'dead-le', 'dead-ne', 'prove-after']);
  });
});

describe('a dead test needs a wire to test (M5)', () => {
  const lift = (inst: Installation, to: Record<string, string | null>) => ({ ...inst, landings: { ...inst.landings, ...to } });
  const start = engine.createInstallation(level);
  const dark = { ...start, devices: { ...start.devices, cu: { ...start.devices.cu, state: { ...start.devices.cu.state, on: false } } } };
  const read = (inst: Installation, a: string, b: string): Action => ({ t: 'measure', instrument: 'voltage-indicator', a, b, value: engine.measure(inst, 'voltage-indicator', a, b).value });
  const pairs = (inst: Installation, l: string, n: string, e: string) => [read(inst, l, n), read(inst, l, e), read(inst, n, e)];
  const cores = ['feed:1:L', 'feed:1:N', 'feed:1:E'] as const;
  const touched = cores.map((ref): Action => ({ t: 'touch', ref }));
  const off3 = lift(dark, { 'feed:1:L': null, 'feed:1:N': null, 'feed:1:E': null });

  it('the cracked socket with its wires taken out proves nothing, and says so', () => {
    expect(left([...touched, ...all, P, ...pairs(off3, 'old.L', 'old.N', 'old.E'), P])).toEqual(['dead-ln', 'dead-le', 'dead-ne', 'prove-after']);
    expect(engine.measure(off3, 'voltage-indicator', 'old.L', 'old.N').meaning).toMatch(/no wire/i);
  });
  it('one empty screw is enough to spoil that test', () => {
    const inst = lift(dark, { 'feed:1:N': null });
    expect(left([touched[1], ...all, P, ...pairs(inst, 'old.L', 'old.N', 'old.E')])).toEqual(['dead-ln', 'dead-ne', 'prove-after']);
  });
  it('the loose cores themselves are a fair place to test', () =>
    expect(left([...touched, ...all, P, ...pairs(off3, ...cores), P])).toEqual([]));
  it('so is the new socket, once the wires have been moved there', () => {
    const inst = lift(dark, { 'feed:1:L': 'new.L', 'feed:1:N': 'new.N', 'feed:1:E': 'new.E' });
    expect(left([...touched, ...all, P, ...pairs(inst, 'new.L', 'new.N', 'new.E'), P])).toEqual([]);
  });
  it('an empty terminal still shows a live reading', () => {
    const l = content.levels.find(x => x.id === 'spur') as WiringLevel;
    const { inst } = engine.applySolution(l, engine.createInstallation(l));
    for (const d of Object.values(inst.devices)) { d.state.on = true; for (const w of Object.values(d.state.ways)) w.on = true; }
    const bare = lift(inst, { 'tail:0:L': null, 'tail:0:N': null });
    expect(engine.measure(bare, 'voltage-indicator', 'fcu.OUT.L', 'fcu.OUT.N').value).toBeGreaterThan(200);
  });
  it('at a dead board, a breaker with nothing in it does not count', () => {
    const pub = content.levels.find(l => l.id === 'switch-on') as WiringLevel;
    const steps = (log: Action[]) => engine.isolation(pub, log).steps.filter(s => s.done).map(s => s.id);
    expect(steps([P, m('cu.W3.L', 'cu.W3.N', 0)])).not.toContain('dead-ln');
    expect(steps([P, m('cu.W2.L', 'cu.W2.N', 0)])).toContain('dead-ln');
    expect(steps([P, m('cu.W1.L', 'main:1:E', 0)])).toContain('dead-le');
  });
});
