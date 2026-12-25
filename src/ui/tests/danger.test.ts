import { expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { dangerIn } from '../board/boardStore';
import { moOnResults } from '../board/moSays';
import { engine } from '../engine';

const l = content.levels.find((x): x is WiringLevel => x.kind === 'wiring' && x.id === 'one-way')!;
const run = (edit: (landings: Record<string, string | null>) => void) => {
  const { inst, log } = engine.applySolution(l, engine.createInstallation(l)); edit(inst.landings);
  return { inst, results: engine.checkGoals(l, inst, log) };
};
it('finds the dangerous spot when the inspection fails, and nothing when it passes', () => {
  const good = run(() => {}); expect(dangerIn(l, good.inst, good.results)).toBeNull();
  const bad = run(w => { for (const k of Object.keys(w)) if (k.endsWith(':E')) w[k] = null; }), d = dangerIn(l, bad.inst, bad.results);
  expect(d?.reads).toBe('No earth'); expect(Number.isFinite(d!.at.x)).toBe(true);
});
it('never calls a dangerous job nearly there', () => {
  const bad = run(w => { for (const k of Object.keys(w)) if (k.endsWith(':E')) w[k] = null; });
  for (const lit of [true, false]) expect(moOnResults(bad.results, new Set(), false, { lit, danger: true }).text).toMatch(/Don’t touch it/);
});
