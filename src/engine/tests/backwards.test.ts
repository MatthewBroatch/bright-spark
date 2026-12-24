import { expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { engine } from '..';

it('Mo does not pass a ceiling light with live and neutral swapped', () => {
  const level = content.levels.find(l => l.id === 'one-way') as WiringLevel;
  const { inst, log } = engine.applySolution(level, engine.createInstallation(level));
  expect(engine.inspect(level, inst)).toEqual([]);
  const bad = { ...inst, landings: { ...inst.landings, 'feed:1:N': 'rose.SL', 'drop:0:N': 'rose.N' } };
  const failed = engine.checkGoals(level, bad, log).filter(g => !g.pass);
  expect(failed.map(g => g.hint).join()).toMatch(/swapped at the light/);
  expect(engine.inspect(level, bad)[0]).toMatchObject({ kind: 'swapped', at: 'rose.SL' });
});
