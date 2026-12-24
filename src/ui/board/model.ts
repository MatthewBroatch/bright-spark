/** Turns an installation into things to draw and things to grab. Pure. */
import type { Installation, TerminalRef, WireColour, WiringLevel } from '../../shared/types';
import { terminalsOf } from '../../shared/devices';
import { SWITCH_TYPES } from '../../shared/devices';
import { layoutOf, looseTips, occupants, polar, sheathPoints, terminalPos, wireEnd, type Control, type EndRef, type Pt } from './layout';
import type { StrandTarget } from './strands';

export interface StrandModel extends StrandTarget { id: string; colour: WireColour; csa: number; end0?: EndRef; end1: EndRef; loose1?: boolean; sleeve0?: WireColour; sleeve1?: WireColour; flowKey: string; flowSign: 1 | -1 }
export interface EndTarget { ref: EndRef; at: Pt; landed: TerminalRef | null; locked: boolean; name: string }
export interface TermTarget { ref: TerminalRef; at: Pt; label: string; tip: string; a: number }
export interface ControlTarget extends Control { device?: string; cable?: string; what: Control['kind'] | 'csa'; at: Pt; name: string }
export interface CableModel { id: string; pts: Pt[]; mid: Pt }
export interface BoardModel { strands: StrandModel[]; ends: EndTarget[]; terms: TermTarget[]; controls: ControlTarget[]; cables: CableModel[] }

/** Work out once per level where every loose core rests. */
export function restingPlaces(level: WiringLevel): Map<EndRef, Pt> {
  const out = new Map<EndRef, Pt>(), used: Pt[] = [];
  for (const c of level.cables) c.ends.forEach((end, i) => {
    if (end.locked) return;
    const tips = looseTips(level, level.devices, end, c.cores.map(x => x.id), used);
    for (const [core, p] of Object.entries(tips)) { out.set(`${c.id}:${i}:${core}`, p); used.push(p); }
  });
  return out;
}
const slotOffset = (i: number, n: number, spread: number, fixed: boolean) => fixed ? (i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? -1 : 1)) * spread : (i - (n - 1) / 2) * spread;
function midOf(pts: Pt[]): Pt {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y)); let half = seg.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < seg.length; i++) { if (half <= seg[i]) { const t = seg[i] ? half / seg[i] : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }; } half -= seg[i]; }
  return pts[0];
}
export function buildModel(level: WiringLevel, inst: Installation, rest: Map<EndRef, Pt>): BoardModel {
  const occ = occupants(inst), strands: StrandModel[] = [], ends: EndTarget[] = [], terms: TermTarget[] = [], controls: ControlTarget[] = [], cables: CableModel[] = [];
  const slot = (t: TerminalRef, e: EndRef) => {
    const p = terminalPos(inst, t); if (!p) return null;
    const l = occ.get(t) ?? [], i = Math.max(0, l.indexOf(e)), k = slotOffset(i, l.length, p.spread ?? 9, (p.spread ?? 9) > 20);
    return { at: polar(p, p.a + 90, k), a: p.a, nudge: k };
  };
  for (const { spec, csa } of Object.values(inst.cables)) {
    const pts = sheathPoints(spec.ends, spec.path), mid = midOf(pts); cables.push({ id: spec.id, pts, mid });
    spec.ends.forEach((end, ei) => {
      const n = spec.cores.length;
      spec.cores.forEach((core, ci) => {
        const ref = `${spec.id}:${ei}:${core.id}`, t = inst.landings[ref] ?? null, s = t ? slot(t, ref) : null;
        const p = polar(end, end.angle + 90, (ci - (n - 1) / 2) * 5), q = s?.at ?? rest.get(ref) ?? polar(end, end.angle, 60);
        strands.push({ id: ref, colour: core.colour, csa, p, pa: end.angle, q, qa: s ? s.a : null, droop: s ? 0.55 : 0.3, end1: ref, loose1: !t, sleeve1: inst.sleeves[ref], flowKey: `${spec.id}:${core.id}`, flowSign: ei === 0 ? -1 : 1 });
        ends.push({ ref, at: s ? polar(s.at, s.a, 24) : q, landed: t, locked: !!end.locked, name: `${core.colour.replace('-', ' and ')} core, ${end.tag ?? spec.id}` });
      });
    });
    if (spec.csaOptions && spec.csaOptions.length > 1) controls.push({ id: `csa:${spec.id}`, kind: 'rating', what: 'csa', cable: spec.id, x: 0, y: 0, w: 110, h: 40, at: mid, name: `Cable size, ${csa} square millimetres. Change it` });
  }
  for (const w of Object.values(inst.wires)) {
    const e0 = wireEnd(w.id, 0), e1 = wireEnd(w.id, 1), a = slot(w.from, e0), b = slot(w.to, e1); if (!a || !b) continue;
    strands.push({ id: w.id, colour: w.colour, csa: w.csa, p: a.at, pa: a.a, q: b.at, qa: b.a, droop: 1, end0: e0, end1: e1, flowKey: w.id, flowSign: 1 });
    ends.push({ ref: e0, at: polar(a.at, a.a, 26), landed: w.from, locked: !!w.locked, name: `${w.colour.replace('-', ' ')} wire` }, { ref: e1, at: polar(b.at, b.a, 26), landed: w.to, locked: !!w.locked, name: `${w.colour.replace('-', ' ')} wire` });
  }
  for (const { spec, state } of Object.values(inst.devices)) {
    const l = layoutOf(spec), info = new Map(terminalsOf(spec).map(t => [t.id, t]));
    for (const [id, p] of Object.entries(l.terms)) { const t = info.get(id); if (t) terms.push({ ref: `${spec.id}.${id}`, at: { x: spec.x + p.x, y: spec.y + p.y }, label: t.label || 'Connector', tip: t.tip, a: p.a }); }
    for (const c of l.controls) {
      if (c.kind === 'switch' && !SWITCH_TYPES.includes(spec.type)) continue;
      const what = spec.label ?? spec.type.replace(/-/g, ' '), way = c.way && spec.props?.ways?.find(w => w.id === c.way);
      const name = c.kind === 'way' && way ? `${way.label} breaker, ${state.ways[way.id]?.on ? 'on' : 'off'}` : c.kind === 'main' ? `Main switch, ${state.on ? 'on' : 'off'}` : c.kind === 'rcd' ? 'RCD reset' : c.kind === 'rating' && way ? `${way.label}: choose breaker size` : c.kind === 'fuse' ? 'Choose the fuse' : `${what}, ${state.on ? 'on' : 'off'}`;
      controls.push({ ...c, what: c.kind, device: spec.id, at: { x: spec.x + c.x, y: spec.y + c.y }, name });
    }
  }
  return { strands, ends, terms, controls, cables };
}

export interface View { cx: number; cy: number; k: number }
export function clampView(v: View, w: number, h: number, bw: number, bh: number): View {
  const fit = Math.min(w / bw, h / bh), k = Math.min(3, Math.max(fit * 0.92, v.k)), hw = w / k / 2, hh = h / k / 2, m = 40;
  const ax = (c: number, half: number, size: number) => size + m * 2 <= half * 2 ? size / 2 : Math.min(size + m - half, Math.max(half - m, c));
  return { k, cx: ax(v.cx, hw, bw), cy: ax(v.cy, hh, bh) };
}
/** Nearest thing within reach. `reach` is in board units. */
export function nearest<T extends { at: Pt }>(list: T[], p: Pt, reach: number, bias: (t: T) => number = () => 0): { t: T; d: number } | null {
  let best: { t: T; d: number } | null = null;
  for (const t of list) { const d = Math.hypot(t.at.x - p.x, t.at.y - p.y) + bias(t); if (d <= reach && (!best || d < best.d)) best = { t, d }; }
  return best;
}
export const inBox = (c: ControlTarget, p: Pt, pad = 0) => Math.abs(p.x - c.at.x) <= c.w / 2 + pad && Math.abs(p.y - c.at.y) <= c.h / 2 + pad;
