import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { board, useBoard } from '../board/boardStore';
import { coachPoint } from '../board/edit';

const jobs = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring' && !!l.coach?.length), s = useBoard.getState;
const step = () => s().level.coach![s().coach];
const at = (l: WiringLevel) => coachPoint(l.coach![s().coach], s().inst);
const answers = (l: WiringLevel) => Object.entries(l.solution.landings ?? {}).filter((x): x is [string, string] => !!x[1]);
/** Isolated the short way, so only the wiring is on trial here. */
const load = (l: WiringLevel) => { board.load(l); if (l.startsLive) useBoard.setState({ powered: false, log: (l.solution.log ?? []).filter(a => a.t !== 'power-on') }); };

describe.each(jobs.map(l => [l.id, l] as const))('%s: Mo keeps up', (_, l) => {
  it('never points at a screw whose wire is already on it, and moves on when the step is done', () => {
    load(l);
    for (let i = 0; i < l.coach!.length; i++) {
      const u = l.coach![i].until; if (u === 'tap' || !('land' in u)) continue;
      useBoard.setState({ coach: i });
      for (const [end, t] of u.land) { if (s().coach !== i || s().inst.landings[end] === t) continue; expect(at(l)).toBe(t); board.land(end, null); board.land(end, t); }
      expect(s().coach, l.coach![i].text).toBeGreaterThan(i);
    }
  });
  it('no line about wiring is left up once every wire is in, whatever order they went in', () => {
    for (const order of [answers(l), answers(l).reverse(), [...answers(l)].sort((a, b) => a[1].localeCompare(b[1]))]) {
      load(l); useBoard.setState({ coach: l.coach!.findIndex(c => typeof c.until === 'object' && ('land' in c.until || 'landed' in c.until)) });
      if (s().coach < 0) return;
      for (const [end, t] of order) { board.land(end, null); board.land(end, t); }
      const u = step()?.until; if (u && u !== 'tap') expect('land' in u || 'landed' in u, step().text).toBe(false);
    }
  });
});

it('First Light takes any side of the switch and the bulb, and the bulb first if you like', () => {
  const l = jobs.find(j => j.id === 'first-light')!, last = l.coach!.length - 1;
  for (const wires of [[['bat.+', 'sw.B'], ['sw.A', 'bulb.B'], ['bulb.A', 'bat.-']], [['bat.+', 'bulb.A'], ['bulb.B', 'sw.A'], ['sw.B', 'bat.-']]]) {
    board.load(l); for (const [a, b] of wires) board.wire(a, b); expect(s().coach).toBe(last);
  }
});
it('stairs: a good way round of your own clears Mo’s lines', () => {
  const l = jobs.find(j => j.id === 'stairs')!; board.load(l);
  const swap: Record<string, string> = { 'strap:0:B': 'sw1.L2', 'strap:0:K': 'join.C', 'strap:0:G': 'sw1.L1', 'strap:1:B': 'sw2.L2', 'strap:1:K': 'sw2.COM', 'strap:1:G': 'sw2.L1' };
  for (const [end, t] of answers(l)) board.land(end, swap[end] ?? t);
  expect(step().until).toEqual({ action: 'power-on' });
});
