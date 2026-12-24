import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../../content';
import { terminalsOf } from '../../shared/devices';
import type { WireColour, WiringLevel } from '../../shared/types';
import { board, useBoard } from '../board/boardStore';
import { coreWord } from '../board/model';
import { termWords } from '../board/termWords';
import { engine } from '../engine';
import { isolationNow } from '../job/isolationNow';
import { WIRE } from '../board/bits';

const level = content.levels.find((l): l is WiringLevel => l.id === 'dead-certain')!;
const s = useBoard.getState, ticks = () => isolationNow(s().level, s().log).report.steps.filter(x => x.done).map(x => x.id);
const test = (a: string, b: string) => { board.instrument(null); board.instrument('voltage-indicator'); board.probe('a', a); board.probe('b', b); };
const safe = () => { board.operate('cu', 'W1', 'way'); board.lock('cu', 'W1'); };

describe('proving it dead, step by step', () => {
  beforeEach(() => { board.load(level); board.instrument('voltage-indicator'); });
  it('says why a dark reading didn’t count', () => {
    test('new.L', 'new.N'); expect(s().note).toMatch(/nothing is wired/);
    test('old.N', 'old.E'); expect(s().note).toMatch(/dark even when it’s live/);
    test('old.L', 'old.N'); expect(s().note).toBeNull(); expect(s().reading?.lamps?.some(Boolean)).toBe(true);
    board.load(level); board.operate('cu', 'W1', 'way'); test('old.L', 'old.N'); expect(s().note).toMatch(/isn’t locked off/);
    board.lock('cu', 'W1'); test('old.L', 'old.N'); expect(s().note).toMatch(/isn’t proved/);
    board.prove(); test('old.L', 'old.L'); test('old.L', 'cu.W1.L'); expect(s().note).toMatch(/same kind/);
    test('old.L', 'old.N'); expect(s().note).toBeNull(); expect(ticks()).toEqual(['off', 'lock', 'prove-before', 'dead-ln']);
    test('old.L', 'old.N'); expect(s().note).toBeNull();
  });
  it('Mo gives each reason once, and drops it when a step lands', () => {
    board.operate('cu', 'W1', 'way'); test('old.L', 'old.N'); expect(s().said?.text).toMatch(/Padlock it/);
    board.hush(); test('old.L', 'old.N'); expect(s().said).toBeNull(); expect(s().note).toMatch(/locked/);
    board.lock('cu', 'W1'); test('old.L', 'old.N'); expect(s().said?.text).toMatch(/Press Prove it first/);
    board.prove(); expect(s().said).toBeNull();
  });
  it('moving the breaker or the padlock with the probes still on brings the news up to date', () => {
    const nail = content.levels.find((l): l is WiringLevel => l.id === 'nail-in-the-wall')!; board.load(nail); test('s1.L', 's1.N'); expect(s().note).toMatch(/breaker isn’t switched off/);
    board.operate('cu', 'W1', 'way'); expect(s().note).toMatch(/isn’t locked off/); expect(s().said?.text).toMatch(/Padlock it/);
    board.lock('cu', 'W1'); expect(s().note).toMatch(/isn’t proved/); expect(s().said?.text).toMatch(/Press Prove it first/);
  });
  it('proving takes the probes off the job and leaves no reading behind', () => {
    test('old.L', 'old.N'); board.prove(); expect(s().proved).toBe(true); expect(s().probes).toEqual({ a: null, b: null }); expect(s().reading).toBeNull();
    board.probe('a', 'old.L'); expect(s().proved).toBe(false);
  });
  it('all seven: Mo says so, even when he has been told to pipe down', () => {
    for (const quiet of [false, true]) {
      board.load(level); if (quiet) board.coachSkip(); safe(); board.instrument('voltage-indicator'); board.prove();
      test('old.L', 'old.N'); test('old.L', 'old.E'); test('old.N', 'old.E'); board.prove(); expect(ticks()).toHaveLength(7);
      expect(s().said?.text ?? level.coach![s().coach].text).toMatch(/That’s proved dead/);
    }
  });
});

it('the brown wire is live, never line', () => {
  for (const c of Object.keys(WIRE) as WireColour[]) expect(coreWord(c)).not.toMatch(/\bline\b/i);
  for (const l of content.levels) if (l.kind === 'wiring') { const i = engine.createInstallation(l); for (const d of l.devices) for (const t of terminalsOf(d)) { const w = termWords(i, `${d.id}.${t.id}`); expect(`${w.name} ${w.text}`).not.toMatch(/\bline\b/i); } }
});
