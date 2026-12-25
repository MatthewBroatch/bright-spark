/** Mo's hands-on benches: what counts, what's next, and that every one in the game can be finished. */
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { benchRead } from '../../shared/lab';
import type { GameContent, LabStep, Level } from '../../shared/types';
import { TOOL_ARTS } from '../board/tools';
import { demoLevels } from '../dev/fixtures';
import { behindScreen, benchWays, cleanLine, isRose, nextTry, pinsOf, sleeveColour, tryMet, tryWords, type TestStep } from '../lab/hands';
import { benchPlan } from '../lab/testing';
import { doneAt, isOpen, nextJob } from '../state/progress';
import { freshSave } from '../state/save';

const labs = [...content.levels, ...demoLevels].flatMap(l => l.kind === 'lab' ? l.steps.map((s): readonly [string, LabStep] => [`${l.id} ${s.id}`, s]) : []);
const pick = <K extends LabStep['kind']>(k: K) => labs.filter((x): x is readonly [string, Extract<LabStep, { kind: K }>] => x[1].kind === k);
const t = { meters: [{ id: 'v', instrument: 'voltage-indicator', name: 'Tester' }], spots: [{ id: 'a', name: 'The cable', art: 'cable', live: 'switch' }, { id: 'b', name: 'L', art: 'rose-live', live: true }], lightSwitch: true, tries: [{ meter: 'v', spot: 'a', light: 'off', say: '' }, { meter: 'v', spot: 'a', light: 'on', say: '' }, { meter: 'v', spot: 'b', say: '' }] } as unknown as TestStep;

describe('trying things', () => {
  it('any order: the one that fits counts, once', () => {
    expect(tryMet(t, [], 'v', 'a', true)).toBe(1); expect(tryMet(t, [1], 'v', 'a', true)).toBe(-1); expect(tryMet(t, [1], 'v', 'b', true)).toBe(2); expect(tryMet(t, [], 'x', 'b', true)).toBe(-1); expect(nextTry(t, [0, 2])).toBe(1); expect(nextTry(t, [0, 1, 2])).toBe(-1);
  });
  it('in order: only the next one counts', () => { const o = { ...t, inOrder: true }; expect(tryMet(o, [], 'v', 'b', false)).toBe(-1); expect(tryMet(o, [], 'v', 'a', false)).toBe(0); expect(tryMet(o, [0, 1], 'v', 'b', false)).toBe(2); });
  it('says the next one plainly', () => { expect(tryWords(t, 0)).toBe('Tester on the cable, light off'); expect(tryWords(t, 2)).toBe('Tester on L'); });
});
describe('the clean-run line fits the bench', () => {
  const of = (...k: string[]) => k.map(kind => ({ kind }) as LabStep);
  it.each([[of('dials', 'work-out', 'pick-fuse'), 0, 'Sums and fuses right first time'], [of('dials', 'pick-fuse'), 2, 'Sums and fuses right first time (2 went wrong)'], [of('strip', 'tag', 'test'), 0, 'Right first time, every time'], [of('strip', 'work-out', 'tag'), 1, 'Everything right first time (1 went wrong)']] as const)('%#', (s, n, line) => expect(cleanLine([...s], n)).toBe(line));
});
describe('every bench can be finished and drawn', () => {
  it.each(pick('fetch'))('fetch: %s', (_, s) => { const ids = s.things.map(x => x.id); expect(new Set(ids).size).toBe(ids.length); for (const a of s.asks) expect(ids).toContain(a.want); for (const x of s.things) expect(TOOL_ARTS).toContain(x.art); });
  it.each(pick('strip'))('strip: %s', (_, s) => { expect(s.cores.length).toBeGreaterThan(1); expect(s.cores.length).toBeLessThan(6); expect(new Set(s.cores.map(c => c.id)).size).toBe(s.cores.length); });
  it.each(pick('tag'))('tag: %s', (_, s) => { for (const w of s.wires) expect(s.tags).toContain(w.want); if (s.how === 'sleeve') for (const x of s.tags) expect(sleeveColour(x), x).not.toBeNull(); });
  it.each(pick('lock-off'))('lock-off: %s', (_, s) => { expect(s.ways.filter(w => w === s.want)).toHaveLength(1); expect(s.ways.length).toBeLessThan(6); expect(content.characters.map(c => c.id)).toContain(s.who); expect(benchWays(s.ways)).toHaveLength(s.ways.length); });
  it.each(pick('join'))('join: %s', (_, s) => { expect(s.lamps.length).toBeGreaterThan(0); expect(s.lamps.length).toBeLessThan(s.as === 'loop' ? 4 : 5); });
  it.each(pick('test'))('test: %s', (_, s) => {
    for (const x of s.tries) { const m = s.meters.find(q => q.id === x.meter), p = s.spots.find(q => q.id === x.spot); expect(m, x.meter).toBeDefined(); expect(p, x.spot).toBeDefined(); if (x.light) expect(s.lightSwitch, 'a light to switch').toBe(true); expect(benchRead(m!, p!, x.light === 'on').display).not.toBe(''); }
    if (s.spots.some(p => p.live === 'switch')) expect(s.lightSwitch).toBe(true);
    const roses = s.spots.filter(isRose); expect(new Set(roses.map(r => r.art)).size).toBe(roses.length);
    // Nothing lies on anything else, and it all stays on the bench.
    for (const [tall, short] of [[true, false], [true, true], [false, false]]) { const p = benchPlan(s.spots, !!s.lightSwitch, tall, short), b = Object.values(p.at); for (const [i, a] of b.entries()) { expect(a.x - a.w / 2).toBeGreaterThanOrEqual(0); expect(a.x + a.w / 2).toBeLessThanOrEqual(p.W); expect(a.y).toBeLessThan(p.H); for (const c of b.slice(i + 1)) expect(Math.abs(a.x - c.x) >= (a.w + c.w) / 2 - 1 || Math.abs(a.y - c.y) >= (a.h + c.h) / 2 - 1).toBe(true); } }
  });
});
describe('which holes, and who stands behind a screen', () => {
  it('reads the pair off the name', () => { expect(['L to N', 'L to earth', 'N to earth', 'Live to neutral', 'Shed socket', 'The cable'].map(pinsOf)).toEqual([['L', 'N'], ['L', 'E'], ['N', 'E'], ['L', 'N'], null, null]); });
  it('the three-pairs lesson tests three different pairs', () => { const s = pick('test').find(([n]) => n === 'off-and-dead pairs')![1]; expect(new Set(s.spots.map(x => pinsOf(x.name)?.join())).size).toBe(3); });
  it('puts the screen up only for the bang Mo asks for', () => { expect(pick('test').filter(([n, s]) => behindScreen(s) && !n.startsWith('dev-')).map(([n]) => n)).toEqual(['dead-meters bang']); });
});
describe('a street with jobs added half way along', () => {
  // The real shape: benches slotted in at the Yard, and a second visit to a house that was finished.
  const lv = (id: string, address: string) => ({ id, address }) as Level, all = [lv('switch', 'No. 5'), lv('bench', 'The Yard'), lv('rose', 'No. 6'), lv('clever', 'No. 5'), lv('ring', 'No. 9'), lv('last', 'No. 11')];
  const c = { levels: all, chapters: [{ levels: all.map(l => l.id) }] } as unknown as GameContent, s = freshSave(); for (const id of ['switch', 'rose', 'ring']) s.levels[id] = { stars: 2, paid: 10 };
  it('locks nothing they had reached, and offers the new ones', () => { expect(all.filter(l => isOpen(c, s, l.id)).map(l => l.id)).toEqual(all.map(l => l.id)); expect(nextJob(c, s)?.id).toBe('bench'); });
  it('leaves the lights on where a second job turns up', () => { expect(doneAt(all, s, 'no 5')).toBe(1); expect(doneAt(all, s, 'No. 5', 'switch')).toBe(0); expect(doneAt(all, s, 'No. 5', 'clever')).toBe(1); expect(doneAt(all, s, 'The Yard')).toBe(0); });
});
