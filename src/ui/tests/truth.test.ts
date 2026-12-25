/** What Mo and the cards say has to match what the player can see. */
import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { GoalResult, WiringLevel } from '../../shared/types';
import { board, useBoard } from '../board/boardStore';
import { applyStep, energised, litCount, switchSteps, toolFor } from '../board/edit';
import { buildModel, restingPlaces } from '../board/model';
import { moOnResults } from '../board/moSays';
import { planRun } from '../board/trace';
import { engine } from '../engine';

const jobs = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring'), job = (id: string) => jobs.find(l => l.id === id)!, s = useBoard.getState;
const solved = (l: WiringLevel) => engine.applySolution(l, engine.createInstallation(l)).inst;
const without = (l: WiringLevel, term: string) => { const i = solved(l); return { ...i, landings: Object.fromEntries(Object.entries(i.landings).map(([e, t]) => [e, t === term ? null : t])) }; };
/** Everything fed, and every switch flicked. */
const allOn = (i: ReturnType<typeof solved>) => { const e = energised(i); return switchSteps(e).reduce(applyStep, e); };
const lit = (l: WiringLevel, i = solved(l)) => { const on = allOn(i); return litCount(on, engine.solve(on)); };

describe('lit', () => {
  it('is lamps and appliances, never a board or an empty socket', () => {
    expect(lit(job('one-way'))).toBe(1); expect(lit(job('one-way'), without(job('one-way'), 'rose.N'))).toBe(0); expect(lit(job('ring-main'))).toBe(3); expect(lit(job('dead-certain'))).toBe(0);
  });
  it('a smart switch that’s awake with the lamp off isn’t a light that’s on', () => {
    const l = job('no-neutral'), i = without(l, 'rose.SL'), on = allOn(i), sol = engine.solve(on); expect(sol.devices.sw.working).toBe(true); expect(litCount(on, sol)).toBe(0);
  });
  it('a dim bulb still counts', () => { const i = allOn(engine.createInstallation(job('two-bulbs'))), sol = engine.solve(i); expect(Object.values(sol.devices).some(d => d.level > 0.03 && d.level < 0.9)).toBe(true); expect(litCount(i, sol)).toBeGreaterThan(0); });
});
describe('how close it says you are', () => {
  const r = (id: string, pass: boolean): GoalResult => ({ id, pass });
  it('never says nearly, whatever the score', () => {
    for (let n = 0; n < 6; n++) for (const rs of [[r('a', true), r('b', false)], [r('a', true), r('b', true), r('c', true), r('d', false)], [r('a', true), r('b', false), r('c', false)], [r('a', false)]])
      expect(moOnResults(rs, new Set(), false, {}).text).not.toMatch(/nearly|close|only/i);
  });
});
describe('the smart switch on the power run', () => {
  const l = job('no-neutral'), run = (i: ReturnType<typeof solved>) => { const rest = restingPlaces(l); return planRun(l, i, x => buildModel(l, x, rest)).trace; };
  it('shows its own trickle coming home on the black', () => { const t = run(solved(l)); expect(t.runs.find(x => x.key === 'new:K')).toMatchObject({ home: true }); expect(t.loads.map(x => x.device).sort()).toEqual(['rose', 'sw']); });
  it('with no neutral, power gets to the switch and stops there', () => { const t = run(without(l, 'sw.N')); expect(t.loads).toEqual([]); expect(t.stops[0].ref).toMatch(/^sw\./); });
});
describe('a line that only waits for Next', () => {
  const live = { ...job('no-neutral'), coach: [{ text: 'Have a look round.', until: 'tap' as const }, { text: 'Off.', until: { isolation: 'off' as const } }, { text: 'Look again.', until: 'tap' as const }, { text: 'Lock it.', until: { isolation: 'lock' as const } }] };
  beforeEach(() => board.load(live));
  it('ticks itself off when you get on with a live job', () => { expect(s().coach).toBe(0); board.operate('cu', 'W1', 'way'); expect(s().coach).toBe(2); board.lock('cu', 'W1'); expect(s().coach).toBe(4); });
  it('Next moves on by one, and the next such line still shows', () => { board.load({ ...live, coach: [live.coach[0], live.coach[2], live.coach[1]] }); board.coachNext(); expect(s().coach).toBe(1); board.coachNext(); expect(s().coach).toBe(2); });
});
describe('the tool strip', () => {
  it('knows which tool Mo is asking for', () => {
    expect([{ isolation: 'lock' }, { isolation: 'prove-before' }, { isolation: 'dead-le' }, { isolation: 'off' }, { land: [['a', 'b']] }, { action: 'power-on' }, 'tap', undefined].map(u => toolFor(u as never))).toEqual(['Padlock', 'Voltage', 'Voltage', null, 'Hand', null, null, null]);
  });
});
