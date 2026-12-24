import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { Action, WiringLevel } from '../../shared/types';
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
