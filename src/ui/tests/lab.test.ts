import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { ampsFrom } from '../../shared/lab';
import { CALC0, FLEX_LAG, dialMax, dropIn, judgeAmps, judgeFuse, labStars, newRig, niceMax, press, readings, snap, stepRig, tidy, work } from '../lab/logic';

const keys = (s: string) => [...s].reduce(press, CALC0), kettle = { name: 'Kettle', watts: 2800, art: 'kettle' };
describe('lab sums', () => {
  it('knobs and meters agree', () => {
    expect(readings(12, 6)).toEqual({ volts: 12, amps: 2, watts: 24 }); expect(dialMax({ min: 0, max: 12, start: 0 }, { min: 4, max: 24, start: 4 })).toEqual({ volts: 15, amps: 3, watts: 40 });
    expect(niceMax(12.17)).toBe(15); expect(niceMax(0.17)).toBe(0.2); expect(snap(3.3, { min: 0, max: 12, start: 0, step: 0.5 })).toBe(3.5); expect(tidy(2800)).toBe('2,800'); expect(tidy(12.17)).toBe('12.2'); expect(tidy(0.174)).toBe('0.17');
  });
  it('the calculator works like one', () => {
    expect(keys('2800÷230=').expr).toBe('12.17'); expect(keys('2800÷230=9').expr).toBe('9'); expect(work('6÷0')).toBeNull(); expect(keys('.5×4=').expr).toBe('2'); expect(keys('05').expr).toBe('5'); expect(keys('12<').expr).toBe('1'); expect(keys('12÷×3').expr).toBe('12×3'); expect(keys('1.2.3').expr).toBe('1.23'); expect(work('2800÷')).toBe(2800); expect(keys('÷').expr).toBe('');
    expect(dropIn(keys('2800÷'), 230).expr).toBe('2800÷230'); expect(dropIn(keys('99'), 2800).expr).toBe('2800');
  });
  it('knows which way a sum went wrong', () => {
    expect(judgeAmps(kettle, 12.17, 0.5).ok).toBe(true); expect(judgeAmps(kettle, 12, 0.5).ok).toBe(true); expect(judgeAmps(kettle, 2800 * 230, 0.5).say).toMatch(/multiplied/); expect(judgeAmps(kettle, 0.082, 0.5).say).toMatch(/wrong way up/); expect(judgeAmps(kettle, 2800, 0.5).say).toMatch(/straight off/); expect(judgeAmps(kettle, 20, 0.5).say).toMatch(/Too many/); expect(judgeAmps(kettle, 5, 0.5).say).toMatch(/Not enough/);
  });
  it('picks', () => { expect(judgeFuse(2800, 13, 13)).toBe('right'); expect(judgeFuse(2800, 3, 13)).toBe('pops'); expect(judgeFuse(1600, 5, 13)).toBe('strained'); expect(judgeFuse(40, 13, 3)).toBe('too-big'); });
  it('stars', () => { expect([labStars(0, 0, 0), labStars(0, 0, 2), labStars(1, 0, 0), labStars(1, 1, 0)]).toEqual([3, 2, 1, 3]); });
});
const run = (fuse: number, amps: number, flex: number, max: number, secs: number) => { let r = newRig(fuse); for (let t = 0; t < secs; t += 0.05) r = stepRig(r, amps, flex, max, 0.05); return r; };
describe('fuse or flex', () => {
  it('small fuse saves the flex, big fuse lets it burn', () => {
    expect(run(3, 12, 3, 12, 5).end).toBe('popped'); expect(run(13, 12, 3, 12, 8).end).toBe('cooked'); expect(run(13, 12, 3, 12, FLEX_LAG * 0.8).end).toBeNull();
    expect(run(3, 3, 3, 12, 20)).toMatchObject({ end: null, heat: 0 }); expect(run(3, 12, 3, 12, 8).heat).toBeLessThan(0.1);
  });
});
describe('every lab job can be finished', () => {
  const steps = content.levels.flatMap(l => l.kind === 'lab' ? l.steps : []);
  it.each(steps.map(s => [s.id, s] as const))('%s', (_, s) => {
    if (s.kind === 'dials') { const hits: number[] = [], V = s.lock?.includes('volts') ? { ...s.volts, min: s.volts.start, max: s.volts.start } : s.volts, O = s.lock?.includes('ohms') ? { ...s.ohms, min: s.ohms.start, max: s.ohms.start } : s.ohms; for (let i = 0; i <= 200; i++) for (let j = 0; j <= 200; j++) { const v = i / 200 * (V.max - V.min) + V.min, o = j / 200 * (O.max - O.min) + O.min, r = readings(V === s.volts ? snap(v, V) : v, O === s.ohms ? snap(o, O) : o)[s.target.read]; if (r >= s.target.from && r <= s.target.to) hits.push(r); } expect(hits.length).toBeGreaterThan(0); const at = readings(s.volts.start, s.ohms.start)[s.target.read]; expect(at < s.target.from || at > s.target.to).toBe(true); }
    if (s.kind === 'fuse-or-flex') { const ends = s.fuses.map(f => run(f, s.amps.max, s.flexAmps, s.amps.max, 12).end); expect(ends).toContain('popped'); expect(ends).toContain('cooked'); }
    if (s.kind === 'pick-fuse') { expect(s.options).toContain(s.expect); expect(s.expect).toBeGreaterThanOrEqual(ampsFrom(s.load.watts, 230) - 0.1); }
    if (s.kind === 'work-out') expect(s.tolerance).toBeGreaterThan(0.05);
  });
  it('steps exist or the job has not landed', () => expect(Array.isArray(steps)).toBe(true));
});
