/** Finding the wire somebody is pointing at. Pure. Distances are to the real curve, so there are no gaps to fall through. */
import { splitCurve, wireCurve, type Curve, type Pt } from './layout';
import type { StrandModel } from './model';

const N = 28, cache = new WeakMap<StrandModel, Pt[]>();
export const curveOf = (x: StrandModel): Curve => wireCurve(x.p, x.pa, x.q, x.qa, undefined, x.droop);
/** The wire as it hangs, as points close enough together to treat as straight in between. */
export function pointsOf(x: StrandModel): Pt[] {
  let p = cache.get(x); if (!p) { const c = curveOf(x); p = Array.from({ length: N + 1 }, (_, i) => splitCurve(c, i / N)[0].d); cache.set(x, p); } return p;
}
/** How far a point is from a line of points. */
export function distTo(pts: Pt[], p: Pt): number {
  let b = Infinity;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], L = (c.x - a.x) ** 2 + (c.y - a.y) ** 2 || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (c.x - a.x) + (p.y - a.y) * (c.y - a.y)) / L)); b = Math.min(b, Math.hypot(p.x - a.x - (c.x - a.x) * t, p.y - a.y - (c.y - a.y) * t)); }
  return b;
}
/** The nearest wire within reach. */
export function strandAt(list: StrandModel[], p: Pt, reach: number, ok: (x: StrandModel) => boolean = () => true): StrandModel | null {
  let best: StrandModel | null = null, d = reach;
  for (const x of list) if (ok(x)) { const n = distTo(pointsOf(x), p); if (n <= d) { d = n; best = x; } }
  return best;
}
const side = (a: Pt, b: Pt, p: Pt) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
/** Every wire a swipe from a to b goes through, nearest the start first. */
export function strandsCrossed(list: StrandModel[], a: Pt, b: Pt, slack = 0): StrandModel[] {
  const hit = list.filter(x => { const p = pointsOf(x); for (let i = 1; i < p.length; i++) if (cross(a, b, p[i - 1], p[i])) return true; return slack > 0 && distTo(p, b) <= slack; });
  return hit.sort((x, y) => distTo(pointsOf(x), a) - distTo(pointsOf(y), a));
}
/** How far along a curve the nearest point to p is, 0 to 1. */
export function nearestT(c: Curve, p: Pt): number { let t = 0.5, d = Infinity; for (let i = 0; i <= 40; i++) { const q = splitCurve(c, i / 40)[0].d, n = Math.hypot(q.x - p.x, q.y - p.y); if (n < d) { d = n; t = i / 40; } } return t; }
