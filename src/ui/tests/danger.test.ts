import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { dangerIn, howBad } from '../board/boardStore';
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
  for (const works of [true, false]) for (const live of [true, false]) for (const dark of [true, false]) expect(moOnResults(bad.results, new Set(), false, { danger: { works, live, dark } }).text).toMatch(/^Don’t touch it/);
});
describe('the danger card tells the truth', () => {
  const says = (id: string, edit: (landings: Record<string, string | null>) => void, lit: boolean) => {
    const j = content.levels.find((x): x is WiringLevel => x.kind === 'wiring' && x.id === id)!, { inst, log } = engine.applySolution(j, engine.createInstallation(j)); edit(inst.landings);
    const rs = engine.checkGoals(j, inst, log), d = dangerIn(j, inst, rs); expect(d).not.toBeNull(); return moOnResults(rs, new Set(), false, { lit, danger: howBad(j, rs, d, lit) }).text;
  };
  const lift = (t: string) => (w: Record<string, string | null>) => { for (const k of Object.keys(w)) if (w[k] === t) w[k] = null; };
  it('says it works only when the inspection is all that fails', () => { expect(says('one-way', w => { for (const k of Object.keys(w)) if (k.endsWith(':E')) w[k] = null; }, true)).toMatch(/It’s working, and it’s dangerous/); });
  it('a dead smart switch with a live N isn’t working', () => { expect(says('no-neutral', lift('sw.N'), false)).toBe('Don’t touch it. It’s not working yet, and something’s live that shouldn’t be.'); });
});
