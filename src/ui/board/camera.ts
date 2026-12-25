/** The board's camera, for scenes that move it. The board plugs itself in here when it mounts. */
import type { Pt } from './layout';
import type { BoardModel, Box, View } from './model';

export interface Rig {
  size(): { w: number; h: number };
  view(): View;
  /** Move without a React redraw. */ paint(v: View): void;
  /** Hand the last painted view back to the board. */ commit(): void;
  /** Where a player starts work. */ home(): View;
  /** Everything worth seeing. */ all(): Box;
  /** Glide out to the whole job, or back in if it's already showing. */ overview(): void;
  /** Glide back to where work starts, with whatever needs doing in the open. */ work(): void;
  model(): BoardModel;
  /** A terminal, core end, device or cable, or the thing a socket feeds. */ find(ref: string, load?: boolean): Pt | null;
}
export const rig: { now: Rig | null } = { now: null };

export interface Inset { t?: number; r?: number; b?: number; l?: number }
/** The view that shows this box in the part of the screen nothing is covering. */
export function fit(b: Box, s: { w: number; h: number }, i: Inset = {}, max = 1.2, pad = 24): View {
  const t = i.t ?? 0, r = i.r ?? 0, bt = i.b ?? 0, l = i.l ?? 0, w = Math.max(60, s.w - l - r - pad * 2), h = Math.max(60, s.h - t - bt - pad * 2);
  const k = Math.min(max, w / Math.max(1, b.x1 - b.x0), h / Math.max(1, b.y1 - b.y0));
  return { k, cx: (b.x0 + b.x1) / 2 + (r - l) / 2 / k, cy: (b.y0 + b.y1) / 2 + (bt - t) / 2 / k };
}
export const around = (ps: Pt[], pad: number): Box => ({ x0: Math.min(...ps.map(p => p.x)) - pad, y0: Math.min(...ps.map(p => p.y)) - pad, x1: Math.max(...ps.map(p => p.x)) + pad, y1: Math.max(...ps.map(p => p.y)) + pad });
export const blend = (a: View, b: View, f: number): View => ({ k: a.k * (b.k / a.k) ** f, cx: a.cx + (b.cx - a.cx) * f, cy: a.cy + (b.cy - a.cy) * f });
