/** Where each wire's colour letters go, for players who can't go by colour. Pure. */
import { splitCurve, type Pt } from './layout';
import { curveOf, distTo, pointsOf } from './pick';
import type { BoardModel } from './model';

export const LETTER = { w: 34, h: 22 };
const TRY = Array.from({ length: 17 }, (_, i) => 0.1 + i * 0.05);
/** How much of two labels' area is shared, 0 to 1. */
export const shared = (a: Pt, b: Pt) => Math.max(0, 1 - Math.abs(a.x - b.x) / (LETTER.w + 2)) * Math.max(0, 1 - Math.abs(a.y - b.y) / (LETTER.h + 2));
/** Slides letters along their wires until none covers another, a screw, or hides under a neighbour, as far as there's room. */
export function placeLetters(m: Pick<BoardModel, 'strands' | 'terms'>): Map<string, number> {
  const out = new Map<string, number>(), at = new Map<string, Pt>();
  const list = m.strands.map((s, i) => ({ s, i, want: s.at ?? 0.5, spots: TRY.map(t => ({ t, p: splitCurve(curveOf(s), t)[0].d })) }));
  // Short wires have the least choice, so they pick first. A second look lets early ones make way for late ones.
  const len = (q: Pt[]) => q.reduce((n, p, i) => n + (i ? Math.hypot(p.x - q[i - 1].x, p.y - q[i - 1].y) : 0), 0), order = [...list].sort((a, b) => len(pointsOf(a.s)) - len(pointsOf(b.s)));
  const own = list.map(({ s }) => { const q = pointsOf(s); return { x0: Math.min(...q.map(p => p.x)) - 60, x1: Math.max(...q.map(p => p.x)) + 60, y0: Math.min(...q.map(p => p.y)) - 60, y1: Math.max(...q.map(p => p.y)) + 60 }; });
  for (let pass = 0; pass < 2; pass++) for (const { s, i, want, spots } of order) {
    const b = own[i], near = list.filter(o => o.s !== s && own[o.i].x0 < b.x1 && own[o.i].x1 > b.x0 && own[o.i].y0 < b.y1 && own[o.i].y1 > b.y0), screws = m.terms.filter(t => t.at.x > b.x0 && t.at.x < b.x1 && t.at.y > b.y0 && t.at.y < b.y1);
    let best = spots[0], low = Infinity;
    for (const c of spots) {
      let cost = Math.abs(c.t - want) * 0.6;
      for (const o of near) { const p = at.get(o.s.id); if (p) cost += (shared(c.p, p) > 0 ? 3 : 0) + shared(c.p, p) * 20; if (o.i > i && distTo(pointsOf(o.s), c.p) < 13) cost += 0.7; }
      for (const t of screws) if (Math.abs(t.at.x - c.p.x) < 28 && Math.abs(t.at.y - c.p.y) < 22) cost += 1.5;
      if (cost < low) { low = cost; best = c; }
    }
    out.set(s.id, Math.round(best.t * 100) / 100); at.set(s.id, best.p);
  }
  return out;
}
