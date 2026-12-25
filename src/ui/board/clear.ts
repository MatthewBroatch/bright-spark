/** Nothing Mo says, and nothing that pops up, may sit on what the player is being told to touch. This finds the view where it doesn't. */
import type { CoachUntil, Installation } from '../../shared/types';
import { nextToLand } from './edit';
import { splitRef, type Pt } from './layout';
import { clampView, type BoardModel, type View } from './model';

/** Something lying over the board, in screen pixels from its top left corner. */
export interface Rect { x: number; y: number; w: number; h: number }
export interface Screen { w: number; h: number }
const onScreen = (p: Pt, v: View, s: Screen): Pt => ({ x: (p.x - v.cx) * v.k + s.w / 2, y: (p.y - v.cy) * v.k + s.h / 2 });
/** Room for a fingertip round a screw. */
export const ROOM = 24;
const covers = (r: Rect, p: Pt, pad: number) => p.x > r.x - pad && p.x < r.x + r.w + pad && p.y > r.y - pad && p.y < r.y + r.h + pad;
export const isClear = (ps: Pt[], v: View, s: Screen, over: Rect[], pad = ROOM) => ps.every(b => { const p = onScreen(b, v, s); return p.x >= pad && p.y >= pad && p.x <= s.w - pad && p.y <= s.h - pad && !over.some(r => covers(r, p, pad)); });

/** The nearest view to this one with every point in the open. Slides first, and only then steps back, never below `minK`. Null if there isn't one. */
export function clearView(v: View, ps: Pt[], s: Screen, over: Rect[], board: { w: number; h: number }, minK: number, pad = ROOM): View | null {
  if (!ps.length || isClear(ps, v, s, over, pad)) return v;
  for (let k = v.k; k >= Math.min(minK, v.k) - 1e-6; k = k * 0.93 < minK && k > minK ? minK : k * 0.93) {
    // Only slides that put the first point somewhere on the screen can work, so look at just those.
    const at = onScreen(ps[0], { ...v, k }, s); let best: View | null = null, least = Infinity;
    for (let y = pad; y <= s.h - pad; y += 12) for (let x = pad; x <= s.w - pad; x += 12) {
      const far = Math.hypot(x - at.x, y - at.y); if (far >= least) continue;
      const c = clampView({ k, cx: v.cx + (at.x - x) / k, cy: v.cy + (at.y - y) / k }, s.w, s.h, board.w, board.h); if (isClear(ps, c, s, over, pad)) { best = c; least = far; }
    }
    if (best) return best;
  }
  return null;
}
/** As many of the points as will go, the first ones mattering most. */
export function clearBest(v: View, ps: Pt[], s: Screen, over: Rect[], board: { w: number; h: number }, minK: number): View {
  for (let n = ps.length; n > 0; n--) for (const pad of n > 1 ? [ROOM, 17] : [ROOM, 17, 10]) { const c = clearView(v, ps.slice(0, n), s, over, board, minK, pad); if (c) return c; }
  return v;
}

export type Tip = { text: string; point?: string; until: CoachUntil };
/** Everything a player has to reach to do what Mo is asking, what he points at first. */
export function needsOf(tip: Tip | null | undefined, at: Pt | null, inst: Installation, m: BoardModel): Pt[] {
  if (!tip) return [];
  const out: Pt[] = at ? [at] : [], u = tip.until, term = (r: string) => m.terms.find(t => t.ref === r)?.at, add = (p?: Pt | null) => { if (p && !out.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 4)) out.push({ x: p.x, y: p.y }); };
  const end = (r: string) => add(m.ends.find(e => e.ref === r)?.at), pills = (f: (c: BoardModel['controls'][number]) => boolean) => m.controls.filter(f).forEach(c => add(c.at));
  if (u === 'tap') return out;
  if ('landed' in u) end(u.landed);
  else if ('land' in u) { const next = nextToLand(u, inst) ?? u.land[0]; if (!at) add(term(next[1])); end(next[0]); }
  else if ('wired' in u) for (const r of u.wired) add(term(r) ?? m.terms.find(t => t.ref.startsWith(`${r}.`))?.at);
  else if ('atLeast' in u) pills(c => c.what === 'csa' && c.cable === u.atLeast[0]);
  else if ('goal' in u) { const [d] = splitRef(tip.point ?? ''); pills(c => c.what === 'fuse' || (c.what === 'rating' && c.device === d)); if (u.goal === 'tested' && d) add(term(`${d}.E`)); }
  else if (('action' in u && (u.action === 'way' || u.action === 'lock')) || ('isolation' in u && (u.isolation === 'off' || u.isolation === 'lock'))) { if (!tip.point || !m.controls.some(c => tip.point === `${c.device}.${c.way}.L`)) pills(c => c.what === 'way'); else pills(c => c.what === 'way' && tip.point === `${c.device}.${c.way}.L`); }
  else if ('isolation' in u && u.isolation.startsWith('dead') && tip.point) { const p = tip.point.slice(0, tip.point.lastIndexOf('.')); for (const t of ['L', 'N', 'E']) add(term(`${p}.${t}`)); }
  return out;
}

/** What is lying over the board just now, wherever it has got to with its entrance. */
export function overlays(board: HTMLElement): Rect[] {
  const out: Rect[] = [];
  for (const el of board.querySelectorAll<HTMLElement>('.mo .bubble, .mo .face, .moask, .tester, .zoom, .notebtn')) {
    let x = 0, y = 0, e: HTMLElement | null = el; while (e && e !== board) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
    if (el.offsetWidth) out.push({ x, y, w: el.offsetWidth, h: el.offsetHeight });
  }
  return out;
}

/** Where a small card about `p` goes: off Mo, off the tester, off whatever else is needed, and out from under the finger. */
export function placeCard(p: Pt, card: { w: number; h: number }, s: Screen, over: Rect[], keep: Pt[], finger: boolean): Pt {
  const gap = finger ? 42 : 34, side = finger ? 46 : 34, { w, h } = card, fitX = (x: number) => Math.max(8, Math.min(s.w - w - 8, x)), fitY = (y: number) => Math.max(8, Math.min(s.h - h - 8, y));
  const xs = [p.x - w / 2, p.x - w + 24, p.x - 24].map(fitX), ys = [p.y - h / 2, p.y - h + 24, p.y - 24].map(fitY);
  const spots: Array<[number, number, number]> = [...xs.map((x, i): [number, number, number] => [x, p.y - gap - h, i * 40]), ...ys.flatMap((y, i): Array<[number, number, number]> => [[p.x + side, y, 200 + i * 40], [p.x - side - w, y, 220 + i * 40]]), ...xs.map((x, i): [number, number, number] => [x, p.y + gap, (finger ? 2500 : 300) + i * 40])];
  let best = { x: xs[0], y: fitY(p.y - gap - h) }, least = Infinity;
  for (const [x0, y0, fuss] of spots) {
    const x = fitX(x0), y = fitY(y0), r = { x, y, w, h }, off = Math.abs(x - x0) + Math.abs(y - y0);
    const lap = over.reduce((n, o) => n + Math.max(0, Math.min(x + w, o.x + o.w) - Math.max(x, o.x)) * Math.max(0, Math.min(y + h, o.y + o.h) - Math.max(y, o.y)), 0);
    const cost = fuss + off * 20 + lap * 3 + keep.filter(q => covers(r, q, 14)).length * 15000 + (covers(r, p, 12) ? 200000 : 0); if (cost < least) { least = cost; best = { x, y }; }
  }
  return best;
}
