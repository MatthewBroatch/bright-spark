import { expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { board, useBoard } from '../board/boardStore';
import { isolationNow } from '../job/isolationNow';

const job = (id: string) => content.levels.find(l => l.id === id) as WiringLevel, s = useBoard.getState;
const test = (a: string, b: string) => { board.instrument(null); board.instrument('voltage-indicator'); board.probe('a', a); board.probe('b', b); };
const hint = () => s().level.coach![s().coach]?.until;
const isolated = () => isolationNow(s().level, s().log).report.steps.filter(x => x.done).map(x => x.id);

it('touching a wire half way through testing takes Mo back to the step that needs doing again', () => {
  board.load(job('dead-certain')); board.operate('cu', 'W1', 'way'); board.lock('cu', 'W1'); board.prove();
  test('old.L', 'old.N'); test('old.L', 'old.E'); test('old.N', 'old.E');
  board.coachNext(); while (JSON.stringify(hint()) !== '{"isolation":"prove-after"}' && hint()) board.coachNext();
  expect(hint()).toEqual({ isolation: 'prove-after' });
  board.land('feed:1:E', null); expect(isolated()).toEqual(['off', 'lock']);
  expect(hint()).toEqual({ isolation: 'prove-before' });
});
it('a tripped breaker goes fully off first, and can always be locked off', () => {
  board.load(job('nail-in-the-wall')); const way = () => s().inst.devices.cu.state.ways.W1;
  board.operate('cu', 'W1', 'way'); expect(way().on).toBe(false);
  useBoard.setState(x => ({ inst: { ...x.inst, devices: { ...x.inst.devices, cu: { ...x.inst.devices.cu, state: { ...x.inst.devices.cu.state, ways: { ...x.inst.devices.cu.state.ways, W1: { on: false, tripped: true } } } } } }, log: [...x.log, { t: 'way', device: 'cu', way: 'W1', on: true }] }));
  board.lock('cu', 'W1'); expect(way()).toMatchObject({ on: false, tripped: false, locked: true }); expect(isolated()).toEqual(['off', 'lock']);
});
