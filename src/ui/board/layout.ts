/** Where everything sits on an accessory. Pure geometry: no React. Units are board units (about 2.2 per mm). */
import type { CableEnd, CoreEndRef, DeviceSpec, Installation, TerminalRef, WiringLevel } from '../../shared/types';

export interface TermPos { x: number; y: number; /** outward direction a wire arrives from, degrees, 90 = down */ a: number; /** gap between conductors sharing it */ spread?: number }
export interface Control { id: string; kind: 'switch' | 'main' | 'way' | 'rcd' | 'rating' | 'fuse'; way?: string; x: number; y: number; w: number; h: number }
/** Box is relative to the device centre. */
export interface Layout { x0: number; y0: number; x1: number; y1: number; terms: Record<string, TermPos>; controls: Control[] }

const T = (x: number, y: number, a = -90, spread = 9): TermPos => ({ x, y, a, spread });

export const CU = { pad: 26, main: 104, rcd: 84, way: 66, top: -120, bottom: 120 };
export function cuColumns(spec: DeviceSpec) {
  const ways = spec.props?.ways ?? [];
  const w = Math.max(230, CU.pad * 2 + CU.main + (spec.props?.boardRcd ? CU.rcd : 0) + ways.length * CU.way);
  let x = -w / 2 + CU.pad;
  const main = x + CU.main / 2; x += CU.main;
  let rcd: number | null = null;
  if (spec.props?.boardRcd) { rcd = x + CU.rcd / 2; x += CU.rcd; }
  return { w, main, rcd, ways: ways.map((way, i) => ({ way, x: x + CU.way * (i + 0.5) })) };
}

export function layoutOf(spec: DeviceSpec): Layout {
  const box = (w: number, h: number, terms: Record<string, TermPos>, controls: Control[] = [], dy = 0): Layout =>
    ({ x0: -w / 2, x1: w / 2, y0: -h / 2 + dy, y1: h / 2 + dy, terms, controls });
  const sw = (x: number, y: number, w: number, h: number): Control => ({ id: 'switch', kind: 'switch', x, y, w, h });
  switch (spec.type) {
    case 'battery': return box(170, 190, { '+': T(-42, -84), '-': T(42, -84) });
    case 'bulb-lv': return box(210, 190, { A: T(-76, 62, 200), B: T(76, 62, -20) });
    case 'switch-lv': return box(250, 120, { A: T(-96, 14, 190), B: T(96, 14, -10) }, [sw(0, -10, 130, 96)]);
    case 'resistor': return box(210, 80, { A: T(-80, 0, 190), B: T(80, 0, -10) });
    case 'supply': return box(180, 270, { L: T(-50, 112, 90), N: T(0, 112, 90), E: T(52, 112, 90) }, [sw(0, 38, 96, 74)]);
    case 'met': return box(230, 74, { E: T(0, 0, -90, 24) });
    case 'pipe': return box(110, 240, { E: T(44, 0, 0) });
    case 'ceiling-rose': return box(224, 224, { N: T(-68, -8, -110, 11), LOOP: T(0, -26, -90, 11), SL: T(68, -8, -70, 11), E: T(0, 62, 90, 12) });
    case 'light': return box(210, 270, { L: T(-58, -96), E: T(0, -96), N: T(58, -96) });
    case 'switch-1way': return box(204, 210, { COM: T(-62, -66), L1: T(0, -66), E: T(68, -66) }, [sw(0, 44, 112, 100)]);
    case 'switch-2way': return box(204, 210, { COM: T(-72, -66), L1: T(-25, -66), L2: T(22, -66), E: T(74, -66) }, [sw(0, 44, 112, 100)]);
    case 'switch-intermediate': return box(204, 230, { A1: T(-66, -86, -110), A2: T(-66, -44, 180), B1: T(66, -86, -70), B2: T(66, -44, 0), E: T(0, -78) }, [sw(0, 56, 112, 100)]);
    case 'switch-smart': return box(204, 210, { L: T(-72, -66), N: T(-25, -66), OUT: T(22, -66), E: T(74, -66) }, [sw(0, 44, 112, 100)]);
    case 'pull-cord': return { ...box(180, 140, { COM: T(-52, -26), L1: T(0, -26), E: T(52, -26) }, [sw(0, 128, 74, 130)]), y1: 196 };
    case 'plug-13a': return box(214, 240, { E: T(0, -74, 90), N: T(-58, 22, 80), L: T(58, 34, 100) }, spec.props?.fuseOptions ? [{ id: 'fuse', kind: 'fuse', x: 66, y: -26, w: 44, h: 84 }] : []);
    case 'socket': {
      const w = spec.props?.gangs === 2 ? 330 : 204;
      return box(w, 230, { N: T(-60, -76, -90, 11), E: T(0, -76, -90, 11), L: T(60, -76, -90, 11) }, spec.props?.gangs === 2 ? [sw(-78, -10, 84, 44), { ...sw(78, -10, 84, 44), id: 'switch2' }] : [sw(56, -6, 72, 44)]);
    }
    case 'fcu': case 'dp-switch': case 'cooker-switch': {
      const ctl = spec.type === 'cooker-switch' ? [sw(-4, 46, 120, 88)] : spec.type === 'dp-switch' ? [sw(0, 44, 92, 96)]
        : [sw(-48, 44, 84, 92), ...(spec.props?.fuseOptions ? [{ id: 'fuse', kind: 'fuse' as const, x: 58, y: 40, w: 78, h: 64 }] : [])];
      return box(250, 230, { 'IN.L': T(-102, -72), 'IN.N': T(-58, -72), E: T(0, -72), 'OUT.N': T(58, -72), 'OUT.L': T(102, -72) }, ctl);
    }
    case 'connector': return box(150, 84, { C: T(0, -8, -90, 25) });
    case 'appliance': return box(220, 240, { L: T(-56, -88), E: T(0, -88), N: T(56, -88) });
    case 'consumer-unit': {
      const c = cuColumns(spec), terms: Record<string, TermPos> = { 'IN.L': T(c.main - 24, -30), 'IN.N': T(c.main + 24, -30), 'IN.E': T(c.main, -90) };
      const controls: Control[] = [{ id: 'main', kind: 'main', x: c.main, y: 24, w: 92, h: 84 }];
      if (c.rcd !== null) controls.push({ id: 'rcd', kind: 'rcd', x: c.rcd, y: 24, w: 72, h: 84 });
      for (const { way, x } of c.ways) {
        if (way.kind === 'spare') continue;
        terms[`${way.id}.E`] = T(x - 18, -90); terms[`${way.id}.N`] = T(x + 18, -64); terms[`${way.id}.L`] = T(x - 4, -30);
        if (way.ratingOptions?.length) controls.push({ id: `rating:${way.id}`, kind: 'rating', way: way.id, x, y: 68, w: 60, h: 34 });
        controls.push({ id: `way:${way.id}`, kind: 'way', way: way.id, x, y: 18, w: 58, h: 64 });
      }
      return { x0: -c.w / 2, x1: c.w / 2, y0: CU.top, y1: CU.bottom, terms, controls };
    }
  }
}

export interface Pt { x: number; y: number }
export const splitRef = (ref: TerminalRef): [string, string] => { const i = ref.indexOf('.'); return [ref.slice(0, i), ref.slice(i + 1)]; };
export function terminalPos(inst: Installation, ref: TerminalRef): (TermPos & { device: DeviceSpec }) | null {
  const [d, t] = splitRef(ref), dev = inst.devices[d]?.spec; if (!dev) return null;
  const p = layoutOf(dev).terms[t]; return p ? { ...p, x: dev.x + p.x, y: dev.y + p.y, device: dev } : null;
}

/** Every conductor end on each terminal, in a stable order: core ends "cable:0:L", free wires "wire#0". */
export type EndRef = string;
export const wireEnd = (id: string, end: 0 | 1): EndRef => `${id}#${end}`;
export function occupants(inst: Installation): Map<TerminalRef, EndRef[]> {
  const m = new Map<TerminalRef, EndRef[]>();
  const add = (t: TerminalRef, e: EndRef) => { const l = m.get(t); if (l) l.push(e); else m.set(t, [e]); };
  for (const [e, t] of Object.entries(inst.landings)) if (t) add(t, e);
  for (const w of Object.values(inst.wires)) { add(w.from, wireEnd(w.id, 0)); add(w.to, wireEnd(w.id, 1)); }
  for (const l of m.values()) l.sort();
  return m;
}

const rad = (d: number) => d * Math.PI / 180;
export const polar = (p: Pt, deg: number, r: number): Pt => ({ x: p.x + Math.cos(rad(deg)) * r, y: p.y + Math.sin(rad(deg)) * r });

/** Reach and turn per core for a fan of loose cores. Every pair keeps neighbouring tips about 90 apart. */
export const FANS: ReadonlyArray<readonly [r: number, step: number]> = [[118, 45], [132, 40], [104, 52], [92, 59]];
/**
 * Resting places for loose cores. The whole fan is placed as one: neighbours can never overlap,
 * and it swings round the end of the sheath until it finds clear wall.
 */
export function looseTips(level: Pick<WiringLevel, 'board'>, devices: DeviceSpec[], end: CableEnd, cores: string[], taken: Pt[] = [], runs: Pt[][] = []): Record<string, Pt> {
  const boxes = devices.map(d => { const l = layoutOf(d); return { x0: d.x + l.x0, x1: d.x + l.x1, y0: d.y + l.y0, y1: d.y + l.y1 }; });
  const within = (p: Pt, m: number) => boxes.some(b => p.x > b.x0 - m && p.x < b.x1 + m && p.y > b.y0 - m && p.y < b.y1 + m);
  const n = cores.length, { w, h } = level.board, e = { x: end.x, y: end.y };
  let best: Pt[] = [], cost = Infinity;
  for (const [r, step] of FANS) for (let turn = -150; turn <= 150; turn += 5) {
    const tips = cores.map((_, i) => polar(e, end.angle + turn + (i - (n - 1) / 2) * step, r));
    let k = Math.abs(turn) * 0.7 + Math.abs(r - 118) * 0.5;
    tips.forEach((p, i) => {
      k += Math.max(0, 34 - p.x, 34 - p.y, p.x - (w - 34), p.y - (h - 34)) * 14;
      if (within(p, 24)) k += 600; else if (within({ x: (p.x + e.x) / 2, y: (p.y + e.y) / 2 }, 0)) k += 70;
      const off = Math.abs(turn + (i - (n - 1) / 2) * step); if (off > 145) k += (off - 145) * 8;   // doubling back over its own sheath
      for (const u of taken) { const d = Math.hypot(u.x - p.x, u.y - p.y); if (d < 90) k += (90 - d) * 14; }
      for (const run of runs) for (let q = 1; q < run.length; q++) if (toSegment(p, run[q - 1], run[q]) < 34) k += 45;
    });
    if (k < cost) { cost = k; best = tips; }
  }
  return Object.fromEntries(cores.map((c, i) => [c, best[i]]));
}
/** Which way a loose core sets off: part way round towards its tip, so it never curls tight against the sheath. */
export const leaning = (end: CableEnd, tip: Pt) => { const d = ((Math.atan2(tip.y - end.y, tip.x - end.x) * 180 / Math.PI - end.angle + 540) % 360) - 180; return end.angle + Math.max(-75, Math.min(75, d * 0.62)); };
export const labelWidth = (t: string) => Math.max(70, t.length * 10 + 26);
/** Where a device's name strip may go, best first. Top middle of the strip, relative to the device. */
export function labelSpots(d: DeviceSpec): Array<Pt & { w: number }> {
  const l = layoutOf(d), w = labelWidth(d.label ?? ''), above = { x: 0, y: l.y0 - 37, w }, below = { x: 0, y: l.y1 + 10, w }, sides = [{ x: l.x1 + w / 2 + 12, y: 40, w }, { x: l.x0 - w / 2 - 12, y: 40, w }];
  return d.type === 'ceiling-rose' ? [above, { x: 0, y: l.y1 + 150, w }, ...sides] : [below, above, ...sides];
}
/** Pick a clear strip position for every named device: off the cables, their cores and each other. */
export function labelPlaces(devices: DeviceSpec[], busy: Pt[], board: { w: number; h: number }): Map<string, Pt & { w: number }> {
  const out = new Map<string, Pt & { w: number }>(), rects: Array<{ x0: number; y0: number; x1: number; y1: number }> = devices.map(d => { const l = layoutOf(d); return { x0: d.x + l.x0, y0: d.y + l.y0, x1: d.x + l.x1, y1: d.y + l.y1 }; });
  devices.forEach((d, me) => {
    if (!d.label) return; let best = labelSpots(d)[0], cost = Infinity;
    labelSpots(d).forEach((p, i) => {
      const r = { x0: d.x + p.x - p.w / 2, x1: d.x + p.x + p.w / 2, y0: d.y + p.y, y1: d.y + p.y + 27 }; let k = i * 3;
      for (const b of busy) if (b.x > r.x0 - 4 && b.x < r.x1 + 4 && b.y > r.y0 - 4 && b.y < r.y1 + 4) k += 6;
      rects.forEach((q, n) => { if (n !== me && r.x1 > q.x0 && r.x0 < q.x1 && r.y1 > q.y0 && r.y0 < q.y1) k += 40; });
      if (r.x0 < 4 || r.x1 > board.w - 4 || r.y0 < 4 || r.y1 > board.h - 4) k += 40;
      if (k < cost) { cost = k; best = p; }
    });
    out.set(d.id, best); rects.push({ x0: d.x + best.x - best.w / 2, x1: d.x + best.x + best.w / 2, y0: d.y + best.y, y1: d.y + best.y + 27 });
  });
  return out;
}
/** A place for the paper tag on a cable end: beside its sheath, off the cores, accessories and other tags. */
export function tagSpot(end: CableEnd, text: string, board: { w: number; h: number }, busy: Pt[], devices: DeviceSpec[], others: Array<Pt & { w?: number }>, scale = 1, strips: Array<{ x0: number; y0: number; x1: number; y1: number }> = [], along?: (back: number) => Pt & { angle: number }): Pt & { hook: Pt; w: number; cost: number } {
  const w = (text.length * 9.6 + 34) * scale; let best = { ...polar(end, end.angle + 180, 60), hook: { x: end.x, y: end.y }, w, cost: Infinity }, cost = Infinity;
  const boxes = devices.map(d => { const l = layoutOf(d); return { x0: d.x + l.x0, x1: d.x + l.x1, y0: d.y + l.y0, y1: d.y + l.y1 }; }).concat(strips);
  for (const back of [30, 60, 95, 130, 170, 215]) for (const side of [90, -90]) for (const gap of [34 * scale, 48 * scale, 66 * scale, 92 * scale, 125 * scale]) {
    const on = along?.(back) ?? { ...polar(end, end.angle + 180, back), angle: end.angle + 180 }, hook = { x: on.x, y: on.y }, out = polar({ x: 0, y: 0 }, on.angle + side, 1);
    const p = { x: hook.x + out.x * (gap - 14 + Math.abs(out.x) * w / 2), y: hook.y + out.y * gap };
    let k = back * 0.3 + gap * 0.4 + (out.y < -0.5 ? 8 : 0);
    k += Math.max(0, w / 2 + 6 - p.x, p.x + w / 2 + 6 - board.w, 22 - p.y, p.y + 22 - board.h) * 12;
    for (const b of busy) if (Math.abs(b.x - p.x) < w / 2 + 12 && Math.abs(b.y - p.y) < 16 * scale + 11) k += 22;
    for (const b of boxes) if (p.x + w / 2 > b.x0 && p.x - w / 2 < b.x1 && p.y + 16 * scale > b.y0 && p.y - 16 * scale < b.y1) k += 130;
    for (const o of others) if (Math.abs(o.x - p.x) < ((o.w ?? w) + w) / 2 + 8 && Math.abs(o.y - p.y) < 38 * scale) k += 150;
    if (k < cost) { cost = k; best = { ...p, hook, w, cost: k }; }
  }
  return best;
}
export function toSegment(p: Pt, a: Pt, c: Pt): number {
  const L = (c.x - a.x) ** 2 + (c.y - a.y) ** 2 || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (c.x - a.x) + (p.y - a.y) * (c.y - a.y)) / L));
  return Math.hypot(p.x - a.x - (c.x - a.x) * t, p.y - a.y - (c.y - a.y) * t);
}

export interface Curve { a: Pt; b: Pt; c: Pt; d: Pt }
/** A droopy bit of copper from p (leaving at pa°) to q (arriving from qa°). o = spring offset. */
export function wireCurve(p: Pt, pa: number | null, q: Pt, qa: number | null, o: Pt = { x: 0, y: 0 }, droop = 1): Curve {
  const D = Math.hypot(q.x - p.x, q.y - p.y), k1 = Math.min(130, 12 + D * 0.38), k2 = Math.min(110, 12 + D * 0.32);
  const sag = Math.min(90, D * 0.13) * droop;
  const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  const b = pa === null ? { x: p.x + (mid.x - p.x) * 0.6, y: p.y + (mid.y - p.y) * 0.6 } : polar(p, pa, k1);
  const c = qa === null ? { x: q.x + (mid.x - q.x) * 0.6, y: q.y + (mid.y - q.y) * 0.6 } : polar(q, qa, k2);
  return { a: p, b: { x: b.x + o.x, y: b.y + sag + o.y }, c: { x: c.x + o.x, y: c.y + sag + o.y }, d: q };
}
const n1 = (v: number) => Math.round(v * 10) / 10;
export const curvePath = ({ a, b, c, d }: Curve) => `M${n1(a.x)} ${n1(a.y)}C${n1(b.x)} ${n1(b.y)} ${n1(c.x)} ${n1(c.y)} ${n1(d.x)} ${n1(d.y)}`;
const mixp = (p: Pt, q: Pt, t: number): Pt => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
export function splitCurve(k: Curve, t: number): [Curve, Curve] {
  const ab = mixp(k.a, k.b, t), bc = mixp(k.b, k.c, t), cd = mixp(k.c, k.d, t), p = mixp(ab, bc, t), q = mixp(bc, cd, t), m = mixp(p, q, t);
  return [{ a: k.a, b: ab, c: p, d: m }, { a: m, b: q, c: cd, d: k.d }];
}
export function curveLength(k: Curve, n = 12): number { let L = 0, p = k.a; for (let i = 1; i <= n; i++) { const q = splitCurve(k, i / n)[0].d; L += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return L; }
/** The last `len` units of the curve, for sleeving and bared copper. */
export const curveTail = (k: Curve, len: number): Curve => splitCurve(k, Math.max(0, 1 - len / Math.max(len + 1, curveLength(k))))[1];

/** Rounded polyline for a sheath. */
export function sheathPoints(ends: [CableEnd, CableEnd], path: Array<[number, number]> = []): Pt[] {
  const s = { x: ends[0].x, y: ends[0].y }, e = { x: ends[1].x, y: ends[1].y };
  if (path.length) return [s, ...path.map(([x, y]) => ({ x, y })), e];
  // No route given: leave each end backwards, then meet square in the middle.
  const a = polar(s, ends[0].angle + 180, 46), b = polar(e, ends[1].angle + 180, 46);
  return [s, a, b, e];
}
export function roundedPath(pts: Pt[], r = 26): string {
  if (pts.length < 2) return '';
  let d = `M${n1(pts[0].x)} ${n1(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i - 1], c = pts[i], n = pts[i + 1];
    const l1 = Math.hypot(c.x - p.x, c.y - p.y) || 1, l2 = Math.hypot(n.x - c.x, n.y - c.y) || 1, k = Math.min(r, l1 / 2, l2 / 2);
    const s = mixp(c, p, k / l1), e = mixp(c, n, k / l2);
    d += `L${n1(s.x)} ${n1(s.y)}Q${n1(c.x)} ${n1(c.y)} ${n1(e.x)} ${n1(e.y)}`;
  }
  const z = pts[pts.length - 1]; return d + `L${n1(z.x)} ${n1(z.y)}`;
}
/** Shift a polyline sideways, for drawing separate cores inside a sheath. */
export function offsetPoints(pts: Pt[], o: number): Pt[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = 0, ny = 0;
    for (const [s, e] of [[a, p], [p, b]] as const) { const l = Math.hypot(e.x - s.x, e.y - s.y); if (l) { nx += -(e.y - s.y) / l; ny += (e.x - s.x) / l; } }
    const l = Math.hypot(nx, ny) || 1; return { x: p.x + nx / l * o, y: p.y + ny / l * o };
  });
}

export const parseEnd = (e: CoreEndRef) => { const [cable, end, core] = e.split(':'); return { cable, end: Number(end) as 0 | 1, core }; };

/** Space for the thing plugged into a socket or plug: first clear spot beside it. */
export function loadSpot(board: { w: number; h: number }, all: DeviceSpec[], ends: Pt[], me: DeviceSpec): Pt {
  const l = layoutOf(me), S = 74, cand: Pt[] = [
    { x: me.x, y: me.y + l.y1 + S + 6 }, { x: me.x + l.x1 + S + 8, y: me.y + 30 }, { x: me.x + l.x0 - S - 8, y: me.y + 30 },
    { x: me.x + l.x1 + S, y: me.y + l.y1 + 40 }, { x: me.x + l.x0 - S, y: me.y + l.y1 + 40 }, { x: me.x, y: me.y + l.y0 - S - 6 },
  ];
  let best = cand[0], cost = Infinity;
  cand.forEach((p, i) => {
    let k = i * 4;
    k += Math.max(0, S - p.x, S - p.y, p.x + S - board.w, p.y + S - board.h) * 6;
    for (const d of all) { if (d === me) continue; const b = layoutOf(d); const ox = Math.min(p.x + S, d.x + b.x1) - Math.max(p.x - S, d.x + b.x0), oy = Math.min(p.y + S, d.y + b.y1) - Math.max(p.y - S, d.y + b.y0); if (ox > 0 && oy > 0) k += Math.min(ox, oy) * 4; }
    for (const e of ends) if (Math.abs(e.x - p.x) < S && Math.abs(e.y - p.y) < S) k += 90;
    if (k < cost) { cost = k; best = p; }
  });
  return best;
}
