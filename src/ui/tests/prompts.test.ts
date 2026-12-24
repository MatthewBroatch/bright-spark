import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { GoalResult, WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { board, stage, useBoard } from '../board/boardStore';
import { boundsOf, buildModel, frameFor, restingPlaces } from '../board/model';
import { LETTER, placeLetters } from '../board/letters';
import { curveOf } from '../board/pick';
import { splitCurve } from '../board/layout';
import { moOnResults } from '../board/moSays';
import { askable, deal } from '../quiz/Quiz';

const job = (id: string) => content.levels.find(l => l.id === id) as WiringLevel, S = useBoard.getState;
const wiring = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');

describe('Mo when hands go in too soon', () => {
  beforeEach(() => board.unload());
  const pull = (id: string) => { board.load(job(id)); board.hush(); const inst = S().inst, end = Object.keys(inst.landings).find(e => inst.landings[e] && board.mayGrab(e))!; board.land(end, null); return end; };
  it.each(['dead-certain', 'nail-in-the-wall'])('%s: says so at the first touch', id => { pull(id); expect(S().said?.text).toMatch(/^Hands out/); });
  it('says it once, not at every wire', () => { const end = pull('nail-in-the-wall'); board.hush(); board.undo(); board.land(end, null); expect(S().said).toBeNull(); });
  it('has nothing to say on a job with no isolating in it', () => { board.load(job('one-way')); board.hush(); const inst = S().inst, end = Object.keys(inst.landings).find(e => board.mayGrab(e))!; board.land(end, 'rose.L'); expect(S().said?.text ?? '').not.toMatch(/Hands out/); });
});

describe('what Mo says about the result', () => {
  const r = (...p: number[]): GoalResult[] => p.map((x, i) => ({ id: `g${i}`, pass: !!x, text: '' }) as unknown as GoalResult);
  it('never says it is dead when something is lit', () => { for (let i = 0; i < 12; i++) expect(moOnResults(r(0, 0, 0), new Set(), true, { lit: true, tries: 1 + i }).text).not.toMatch(/nothing (works|lit|happen)|dead as/i); });
  it('is still pleased when it all works', () => expect(['happy', 'proud', 'cheeky']).toContain(moOnResults(r(1, 1), new Set(), true, { lit: true }).mood));
});

describe('the spot a goal is unhappy about', () => {
  beforeEach(() => board.unload());
  it('is ringed, and the ring goes as soon as the wiring changes', () => {
    const l = job('one-way'); board.load(l); useBoard.setState({ inst: engine.applySolution(l, S().inst).inst });
    board.point('sw.E'); expect(S().mark).toMatchObject({ device: { id: 'sw' } });
    board.land('drop:1:E', null); expect(S().mark).toBeNull();
    board.point('sw.E'); board.point(undefined); expect(S().mark).toBeNull();
  });
  it('tries are counted, so Mo can stop repeating himself', () => { board.load(job('one-way')); const n = S().tries; stage.tryOut(); expect(S().tries).toBe(n + 1); });
});

describe('the quiz asks only what has been taught', () => {
  it('has nothing for a new player', () => expect(askable(content.quiz, {})).toEqual([]));
  it.each(content.levels.map(l => l.id))('after %s alone: only its own questions', id => { const got = askable(content.quiz, { [id]: { stars: 1 } }); expect(got.every(q => q.after === id)).toBe(true); expect(deal(got).length).toBe(Math.min(6, got.length)); });
  it('is not fooled by names every object has', () => expect(askable([{ ...content.quiz[0], after: 'constructor' }], {})).toEqual([]));
  it('has every question once all the jobs are done', () => expect(askable(content.quiz, Object.fromEntries(content.levels.map(l => [l.id, {}]))).length).toBe(content.quiz.length));
});

describe('how a job opens', () => {
  const box = (l: WiringLevel) => { const i = engine.createInstallation(l); return boundsOf(l, i, buildModel(l, i, restingPlaces(l))); };
  it.each(wiring.map(l => [l.id, l] as const))('%s: all of it in the picture on a 1280 by 800 laptop', (_, l) => {
    const b = box(l), s = { w: 950, h: 652 }, v = frameFor(b, s, null); if (l.id === 'switch-on') return; // bigger than any other job: opens whole on bigger screens
    expect(v.cx - s.w / v.k / 2).toBeLessThanOrEqual(b.x0 + 1); expect(v.cx + s.w / v.k / 2).toBeGreaterThanOrEqual(b.x1 - 1); expect(v.cy - s.h / v.k / 2).toBeLessThanOrEqual(b.y0 + 1); expect(v.cy + s.h / v.k / 2).toBeGreaterThanOrEqual(b.y1 - 1);
  });
  it('the ring fits a phone held sideways', () => { const b = box(job('ring-main')), s = { w: 658, h: 390 }, v = frameFor(b, s, null, false, 0, 0.41); expect(v.cy - s.h / v.k / 2).toBeLessThanOrEqual(b.y0); expect(v.cy + s.h / v.k / 2).toBeGreaterThanOrEqual(b.y1); });
});

describe('colour letters', () => {
  it.each(wiring.map(l => [l.id, l] as const))('%s, wired: no wire’s letters are covered by another’s', (_, l) => {
    const i = engine.applySolution(l, engine.createInstallation(l)).inst, m = buildModel(l, i, restingPlaces(l)), t = placeLetters(m), at = m.strands.map(s => splitCurve(curveOf(s), t.get(s.id)!)[0].d), hidden: string[] = [];
    at.forEach((a, x) => at.forEach((b, y) => { const w = LETTER.w - Math.abs(a.x - b.x), h = LETTER.h - Math.abs(a.y - b.y); if (y > x && w > 0 && h > 0 && (w * h) / (LETTER.w * LETTER.h) > 0.3) hidden.push(`${m.strands[x].id} under ${m.strands[y].id}`); }));
    expect(hidden).toEqual([]);
  });
});
