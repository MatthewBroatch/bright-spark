/**
 * Springy copper. Each conductor is one curve with two ends and a wobble; ends ease to where they belong
 * (fast, like a magnet) and the belly of the wire lags, swings and settles.
 * Runs outside React: one rAF loop writes path data straight to the DOM, and stops when everything is still.
 */
import { curvePath, curveTail, splitCurve, wireCurve, type Pt } from './layout';

export interface StrandTarget { p: Pt; pa: number | null; q: Pt; qa: number | null; droop: number }
export interface StrandEls { full: SVGPathElement[]; tails: Array<{ el: SVGPathElement; len: number; end: 0 | 1 }>; mid?: SVGGElement | null; at?: number }
interface Node { t: StrandTarget; p: Pt; q: Pt; pa: number | null; qa: number | null; o: Pt; v: Pt; els: StrandEls | null; dragP: Pt | null; dragQ: Pt | null; still: boolean }

const nodes = new Map<string, Node>();
let raf = 0, last = 0;
export const strandConfig = { calm: false };

const rev = (n: ReturnType<typeof wireCurve>) => ({ a: n.d, b: n.c, c: n.b, d: n.a });
function draw(n: Node) {
  if (!n.els) return;
  const k = wireCurve(n.p, n.pa, n.q, n.qa, n.o, n.t.droop), d = curvePath(k);
  for (const e of n.els.full) e.setAttribute('d', d);
  for (const t of n.els.tails) t.el.setAttribute('d', curvePath(curveTail(t.end ? k : rev(k), t.len)));
  if (n.els.mid) { const m = splitCurve(k, n.els.at ?? 0.5)[0].d; n.els.mid.setAttribute('transform', `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`); }
}
function tick(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now; let busy = false;
  for (const n of nodes.values()) {
    if (n.still) continue;
    const tp = n.dragP ?? n.t.p, tq = n.dragQ ?? n.t.q;
    const ease = strandConfig.calm ? 1 : 1 - Math.exp(-dt * (n.dragP || n.dragQ ? 60 : 26));
    const dx = (tp.x - n.p.x) * ease, dy = (tp.y - n.p.y) * ease, ex = (tq.x - n.q.x) * ease, ey = (tq.y - n.q.y) * ease;
    n.p = { x: n.p.x + dx, y: n.p.y + dy }; n.q = { x: n.q.x + ex, y: n.q.y + ey };
    n.pa = n.dragP ? null : n.t.pa; n.qa = n.dragQ ? null : n.t.qa;
    if (strandConfig.calm) { n.o = { x: 0, y: 0 }; n.v = { x: 0, y: 0 }; }
    else {
      n.o.x -= (dx + ex) * 0.42; n.o.y -= (dy + ey) * 0.42;
      const m = Math.hypot(n.o.x, n.o.y); if (m > 90) { n.o.x *= 90 / m; n.o.y *= 90 / m; }
      n.v.x += (-150 * n.o.x - 8.5 * n.v.x) * dt; n.v.y += (-150 * n.o.y - 8.5 * n.v.y) * dt;
      n.o.x += n.v.x * dt; n.o.y += n.v.y * dt;
    }
    draw(n);
    const rest = Math.abs(tp.x - n.p.x) + Math.abs(tp.y - n.p.y) + Math.abs(tq.x - n.q.x) + Math.abs(tq.y - n.q.y) < 0.2 && Math.hypot(n.o.x, n.o.y) < 0.25 && Math.hypot(n.v.x, n.v.y) < 3;
    if (rest) { n.p = { ...tp }; n.q = { ...tq }; n.o = { x: 0, y: 0 }; n.v = { x: 0, y: 0 }; draw(n); n.still = true; } else busy = true;
  }
  raf = busy ? requestAnimationFrame(tick) : 0;
}
function wake(n: Node) { n.still = false; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
// A hidden page gets no animation frames, so snap everything home instead of freezing mid-swing.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) settleAll(); });
export function settleAll() { for (const n of nodes.values()) { n.p = { ...(n.dragP ?? n.t.p) }; n.q = { ...(n.dragQ ?? n.t.q) }; n.pa = n.t.pa; n.qa = n.t.qa; n.o = { x: 0, y: 0 }; n.v = { x: 0, y: 0 }; draw(n); } }

const same = (a: StrandTarget, b: StrandTarget) => a.p.x === b.p.x && a.p.y === b.p.y && a.q.x === b.q.x && a.q.y === b.q.y && a.pa === b.pa && a.qa === b.qa && a.droop === b.droop;
export const strands = {
  mount(key: string, t: StrandTarget, els: StrandEls) {
    const n = nodes.get(key);
    if (n) { n.els = els; if (!same(n.t, t)) { n.t = t; wake(n); } draw(n); if (document.hidden) settleAll(); return; }
    const m: Node = { t, p: { ...t.p }, q: { ...t.q }, pa: t.pa, qa: t.qa, o: { x: 0, y: 0 }, v: { x: 0, y: 0 }, els, dragP: null, dragQ: null, still: true };
    nodes.set(key, m); draw(m);
  },
  unmount(key: string) { nodes.delete(key); },
  drag(key: string, end: 0 | 1, at: Pt | null) { const n = nodes.get(key); if (!n) return; if (end) n.dragQ = at; else n.dragP = at; wake(n); if (document.hidden) settleAll(); },
  /** Give a wire a nudge, e.g. when something goes bang nearby. */
  kick(power = 260) { if (strandConfig.calm) return; for (const n of nodes.values()) { n.v.x += (Math.random() - 0.5) * power; n.v.y += (Math.random() - 0.5) * power; wake(n); } },
};
