import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { board, useBoard } from '../board/boardStore';
import { splitCurve } from '../board/layout';
import { buildModel, restingPlaces, type StrandModel } from '../board/model';
import { curveOf, distTo, nearestT, pointsOf, strandAt, strandsCrossed } from '../board/pick';

const strand = (id: string, x0: number, y0: number, x1: number, y1: number): StrandModel => ({ id, colour: 'brown', csa: 1, p: { x: x0, y: y0 }, pa: 90, q: { x: x1, y: y1 }, qa: 90, droop: 1, end0: `${id}#0`, end1: `${id}#1`, flowKey: id, flowSign: 1 });
const job = (id: string) => content.levels.find(l => l.id === id) as WiringLevel, S = useBoard.getState;

describe('pointing at a wire', () => {
  it('finds a very long wire anywhere along it, with no gaps', () => {
    const long = strand('w1', 60, 80, 1900, 240), c = curveOf(long);
    for (let i = 0; i <= 500; i++) { const p = splitCurve(c, i / 500)[0].d; expect(distTo(pointsOf(long), p)).toBeLessThan(4); expect(strandAt([long], { x: p.x, y: p.y + 12 }, 18)?.id).toBe('w1'); }
    expect(strandAt([long], { x: 900, y: 900 }, 30)).toBeNull();
  });
  it('takes the nearest of two, not the first', () => { const a = strand('a', 0, 100, 800, 100), b = strand('b', 0, 160, 800, 160), p = splitCurve(curveOf(b), 0.4)[0].d; expect(strandAt([a, b], { x: p.x, y: p.y - 6 }, 90)?.id).toBe('b'); });
  it('a fast swipe catches every wire it jumps over, in order', () => { const l = [300, 200, 100].map(y => strand(`y${y}`, 0, y, 900, y)); expect(strandsCrossed(l, { x: 450, y: 60 }, { x: 460, y: 700 }).map(x => x.id)).toEqual(['y100', 'y200', 'y300']); expect(strandsCrossed(l, { x: 450, y: 600 }, { x: 460, y: 700 })).toEqual([]); });
  it('cuts where you clicked', () => { const c = curveOf(strand('a', 0, 0, 1000, 0)); expect(nearestT(c, splitCurve(c, 0.25)[0].d)).toBeCloseTo(0.25, 1); });
});
describe('snips', () => {
  const solved = (id: string) => { const l = job(id); board.load(l); useBoard.setState({ inst: engine.applySolution(l, S().inst).inst }); return l; };
  beforeEach(() => board.unload());
  it('one cut is one undo', () => { solved('first-light'); const ws = Object.keys(S().inst.wires); expect(board.cut(ws[0])).toBe('cut'); expect(S().inst.wires[ws[0]]).toBeUndefined(); board.undo(); expect(Object.keys(S().inst.wires).sort()).toEqual(ws.sort()); });
  it('a swipe through several is one undo too', () => { solved('two-bulbs'); const ws = Object.keys(S().inst.wires); expect(ws.length).toBeGreaterThan(2); ws.forEach((w, i) => board.cut(w, undefined, i > 0)); expect(Object.keys(S().inst.wires)).toEqual([]); expect(S().undo.length).toBe(1); board.undo(); expect(Object.keys(S().inst.wires).length).toBe(ws.length); });
  it('lets a core go but keeps the cable', () => {
    const l = solved('one-way'), m = buildModel(l, S().inst, restingPlaces(l)), core = m.strands.find(x => !x.loose1 && !m.ends.find(e => e.ref === x.end1)!.locked)!, cables = Object.keys(S().inst.cables);
    expect(board.cut(core.id)).toBe('cut'); expect(S().inst.landings[core.id]).toBeNull(); expect(Object.keys(S().inst.cables)).toEqual(cables); expect(board.cut(core.id)).toBe('nothing');
  });
  it('refuses what is already made off, and says so', () => { const l = solved('one-way'), m = buildModel(l, S().inst, restingPlaces(l)), e = m.ends.find(x => x.locked && x.landed)!; expect(board.cut(e.ref)).toBe('refused'); expect(S().inst.landings[e.ref]).toBe(e.landed); expect(S().said).toBeTruthy(); });
  it('won’t cut with the power on', () => { solved('first-light'); useBoard.setState({ powered: true }); const w = Object.keys(S().inst.wires)[0]; expect(board.cut(w)).toBe('refused'); expect(S().inst.wires[w]).toBeTruthy(); expect(S().shocks).toBe(0); });
  it('cutting a live core on a live job is a shock', () => {
    const l = job('dead-certain'); board.load(l); const s = S(), live = Object.entries(s.inst.landings).find(([e, t]) => t && !s.inst.cables[e.split(':')[0]].spec.ends[Number(e.split(':')[1])].locked && engine.isLive(s.inst, t))!;
    expect(board.cut(live[0])).toBe('refused'); expect(S().shocks).toBe(1); expect(S().inst.landings[live[0]]).toBe(live[1]);
  });
});
