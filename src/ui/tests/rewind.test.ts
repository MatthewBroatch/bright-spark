import { describe, expect, it, beforeEach } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { board, tipNow, useBoard } from '../board/boardStore';
import { screwName } from '../board/termWords';

const job = (id: string) => content.levels.find((l): l is WiringLevel => l.kind === 'wiring' && l.id === id)!, s = useBoard.getState;
const isolated = (l: WiringLevel) => { board.load(l); useBoard.setState({ powered: false, log: (l.solution.log ?? []).filter(a => a.t !== 'power-on') }); };
beforeEach(() => board.load(job('plug-top')));

describe('Mo goes back when work is undone', () => {
  it('undo and redo take him back and forward', () => {
    const [a, b] = job('plug-top').coach!; const la = (a.until as { landed: string }).landed, lb = (b.until as { landed: string }).landed;
    board.land(la, a.point!); board.land(lb, b.point!); expect(s().coach).toBe(2);
    board.undo(); expect(s().coach).toBe(1); board.undo(); expect(s().coach).toBe(0); board.redo(); expect(s().coach).toBe(1);
  });
  it('taking an early wire off goes back to that wire, and putting it back returns', () => {
    const c = job('plug-top').coach!, end = (i: number) => (c[i].until as { landed: string }).landed;
    for (const i of [0, 1, 2]) board.land(end(i), c[i].point!); const was = s().coach;
    board.land(end(0), null); expect(s().coach).toBe(0); board.land(end(0), c[0].point!); expect(s().coach).toBe(was);
  });
  it('a different order never makes him bounce', () => {
    for (const l of content.levels) {
      if (l.kind !== 'wiring' || !l.coach?.length || l.startsLive) continue; board.load(l); let top = 0;
      for (const [e, t] of Object.entries(l.solution.landings ?? {}).reverse()) { if (!t) continue; board.land(e, t); expect(s().coach, `${l.id} ${e}`).toBeGreaterThanOrEqual(top); top = s().coach; }
    }
  });
  it('undo in a live job goes back to the wire, not to the padlock', () => {
    const l = job('dead-certain'), i = l.coach!.findIndex(c => typeof c.until === 'object' && 'land' in c.until); isolated(l); useBoard.setState({ coach: i });
    const u = l.coach![i].until as { land: Array<[string, string]> }; for (const [e, t] of u.land) { if (s().inst.landings[e]) board.land(e, null); board.land(e, t); }
    expect(s().coach).toBeGreaterThan(i); board.undo(); expect(s().coach).toBe(i);
  });
});

describe('waving Mo away', () => {
  it('hides only that tip, stays quiet about it, and comes back when asked', () => {
    const c = job('plug-top').coach!, end = (i: number) => (c[i].until as { landed: string }).landed;
    expect(tipNow(s())).toBe(c[0]); board.coachSkip(); expect(tipNow(s())).toBeNull(); board.coachAsk(); expect(tipNow(s())).toBe(c[0]);
    board.coachSkip(); board.land(end(0), c[0].point!); expect(tipNow(s())).toBe(c[1]);
    board.coachSkip(); board.undo(); expect(s().coach).toBe(0); expect(tipNow(s())).toBeNull();
  });
});

describe('switching on half way through a live job', () => {
  const l = job('dead-certain');
  const locked = () => { isolated(l); const cu = l.devices.find(d => d.type === 'consumer-unit')!, inst = structuredClone(s().inst), w = Object.values(inst.devices[cu.id].state.ways)[0]; w.on = false; w.locked = true; useBoard.setState({ inst, coach: 9 }); };
  it('asks first, and "leave it locked" changes nothing', () => {
    locked(); const before = s().inst; void board.powerOn(); expect(s().ask).toBe(true); expect(s().phase).not.toBe('sequence'); board.stay(); expect(s().ask).toBe(false); expect(s().inst).toBe(before);
  });
  it('after a failed switch-on Mo says the padlocks are off, then starts again at the breaker', () => {
    locked(); useBoard.setState({ log: [...s().log, { t: 'power-on' }], powered: true, phase: 'results', before: s().inst, results: l.goals.map(g => ({ id: g.id, pass: false })) as never, coach: l.coach!.length });
    board.powerOff(); expect(s().phase).toBe('live'); expect(s().said?.text).toMatch(/padlocks are off/); useBoard.setState({ said: null }); board.instrument(null);
    expect(tipNow(s())?.text ?? '').toMatch(/off/i);
  });
});

it('the wrong screw on the right thing gets a word from Mo at once, and doesn’t count', () => {
  const c = job('plug-top').coach!, end = (c[0].until as { landed: string }).landed; board.land(end, c[1].point!);
  expect(s().coach).toBe(0); expect(s().said?.text).toMatch(/Not that screw/); board.land(end, c[0].point!); expect(s().said).toBeNull(); expect(s().coach).toBe(1);
});
it('changing the size moves a read-only tip along', () => {
  const l = job('shower-power'), i = l.coach!.findIndex(c => c.until === 'tap'); board.load(l); useBoard.setState({ coach: i }); const id = Object.keys(s().inst.cables)[0];
  board.csa(id, 10 as never); expect(s().coach).toBeGreaterThan(i);
});
it('names the screw the way you’d say it, and says which breaker', () => {
  const l = content.levels.find(x => x.id === 'the-board') as WiringLevel; board.load(l); const { inst } = s();
  expect([screwName(inst, 'cu.W2.E'), screwName(inst, 'cu.IN.E'), screwName(inst, 'cu.W2.L'), screwName(inst, 'cu.IN.N')]).toEqual(['the earth bar', 'the earth bar', 'L on the Sockets breaker', 'N on the main switch']);
});
it('an old message doesn’t come back after the power has been on', () => {
  board.load(content.levels.find(x => x.id === 'dead-certain') as WiringLevel); board.operate('cu', 'W1', 'way'); board.lock('cu', 'W1'); expect(s().toast?.text).toMatch(/Locked off/);
  board.powerOff(); expect(s().toast).toBeNull();
});
