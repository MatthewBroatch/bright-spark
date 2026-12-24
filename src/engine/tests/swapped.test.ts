import { expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { engine } from '..';

it('says so when the meter tails are swapped at the main switch', () => {
  const level = content.levels.find(l => l.id === 'the-board') as WiringLevel;
  const { inst, log } = engine.applySolution(level, engine.createInstallation(level));
  const bad = { ...inst, landings: { ...inst.landings, 'tails:1:L': 'cu.IN.N', 'tails:1:N': 'cu.IN.L' } };
  const r = engine.checkGoals(level, bad, log).find(g => g.id === 'main')!;
  expect(r.pass).toBe(false);
  expect(r.hint).toMatch(/swapped/);
  expect(r.at).toBe('cu.IN.L');
  expect(engine.checkGoals(level, inst, log).find(g => g.id === 'main')!.pass).toBe(true);
  const loose = { ...inst, landings: { ...inst.landings, 'tails:1:N': null } };
  expect(engine.checkGoals(level, loose, log).find(g => g.id === 'main')!.hint).not.toMatch(/swapped/);
});
