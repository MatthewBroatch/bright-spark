/** Turns an installation into things to draw and things to grab. Pure. */
import type { Installation, TerminalRef, WireColour, WiringLevel } from '../../shared/types';
import { termWords } from './termWords';
import { SWITCH_TYPES } from '../../shared/devices';
import { labelPlaces, layoutOf, leaning, looseTips, splitCurve, tagSpot, wireCurve, occupants, polar, sheathPoints, terminalPos, wireEnd, type Control, type EndRef, type Pt } from './layout';
import type { StrandTarget } from './strands';
import { WIRE } from './bits';

export interface StrandModel extends StrandTarget { id: string; colour: WireColour; csa: number; end0?: EndRef; end1: EndRef; loose1?: boolean; /** on a call-out: it was off its screw when you got there, so nothing lights it up */ fell?: boolean; /** where its letters sit */ at?: number; sleeve0?: WireColour; sleeve1?: WireColour; flowKey: string; flowSign: 1 | -1 }
export interface EndTarget { ref: EndRef; at: Pt; landed: TerminalRef | null; locked: boolean; name: string; word: string }
export interface TermTarget { ref: TerminalRef; at: Pt; /** said about it */ name: string; text: string; where: string; a: number }
export interface ControlTarget extends Control { device?: string; cable?: string; what: Control['kind'] | 'csa'; at: Pt; name: string }
export interface CableModel { id: string; pts: Pt[]; mid: Pt }
export interface BoardModel { strands: StrandModel[]; ends: EndTarget[]; terms: TermTarget[]; controls: ControlTarget[]; cables: CableModel[] }

/** Work out once per level where every loose core rests. */
export function restingPlaces(level: WiringLevel): Map<EndRef, Pt> {
  const out = new Map<EndRef, Pt>(), runs = level.cables.map(c => sheathPoints(c.ends, c.path));
  // Three goes round: the first fan down can't know where the rest will want to be.
  for (let go = 0; go < 3; go++) level.cables.forEach((c, k) => c.ends.forEach((end, i) => {
    if (end.locked) return;
    const mine = `${c.id}:${i}:`, taken = [...out].filter(([ref]) => !ref.startsWith(mine)).map(([, p]) => p);
    for (const [core, p] of Object.entries(looseTips(level, level.devices, end, c.cores.map(x => x.id), taken, runs.filter((_, q) => q !== k)))) out.set(mine + core, p);
  }));
  // On a call-out a wire that has dropped out hangs right by its own screw. It's there to be found, but not by a glance from the door.
  const sound = level.callOut?.call.circuit, stand = { devices: Object.fromEntries(level.devices.map(d => [d.id, { spec: d }])) } as unknown as Installation;
  sound?.cables.forEach((c, k) => c.ends.forEach((end, i) => { for (const [core, t] of Object.entries(end.landed ?? {})) { const p = level.cables[k]?.ends[i].landed?.[core] ? null : terminalPos(stand, t); if (p) out.set(`${c.id}:${i}:${core}`, polar(p, p.a, 25)); } }));
  return out;
}
/** A job with a battery in it: wires are plus and minus, not line and neutral. */
const isBench = (inst: Installation) => Object.values(inst.devices).some(d => d.spec.type === 'battery');
/** The one readable tag for a core: what colour it is and what that colour is for. */
export function coreWord(c: WireColour, o: { kind?: string; sleeve?: WireColour; bench?: boolean; switching?: boolean } = {}): string {
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1), name = WIRE[c].name, maybe = o.switching && o.kind === 'twin-earth' ? 'usually neutral' : 'neutral';
  const job: Partial<Record<WireColour, string>> = { 'brown': 'live', 'blue': maybe, 'green-yellow': 'earth', 'bare': 'earth', 'black': 'live', 'grey': 'live', 'old-red': 'live', 'old-black': maybe };
  if (o.sleeve && o.sleeve !== c) return `${cap(name)}, sleeved ${WIRE[o.sleeve].name}: ${job[o.sleeve] === 'usually neutral' ? 'neutral' : job[o.sleeve] ?? 'marked'}`;
  if (c === 'bench-red' || c === 'bench-black') return o.bench ? `${cap(name)}: ${c === 'bench-red' ? 'plus side' : 'minus side'}` : cap(name);
  return job[c] ? `${cap(name)}: ${job[c]}` : cap(name);
}
export interface TagModel { key: string; text: string; x: number; y: number; w: number; hook: Pt }
/** So far along a cable from its end, corners and all, and which way it's going there. */
const walk = (pts: Pt[]) => (back: number): Pt & { angle: number } => {
  let left = back; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.y - a.y), angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; if (left <= L || i === pts.length - 1) { const t = L ? Math.min(1, left / L) : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle }; } left -= L; }
  return { ...pts[0], angle: 0 };
};
/** Paper tags, placed once per job around the cores as they first lie. */
export function tagPlaces(level: WiringLevel, m: BoardModel, scale = 1): { tags: TagModel[]; labels: Map<string, Pt & { w: number }> } {
  const busy: Pt[] = [], out: TagModel[] = [];
  for (const x of m.strands) { const c = wireCurve(x.p, x.pa, x.q, x.qa, undefined, x.droop); for (let i = 1; i <= 8; i++) busy.push(splitCurve(c, i / 8)[0].d); if (x.loose1) busy.push(x.q, x.q, x.q); }
  for (const c of m.cables) for (let i = 1; i < c.pts.length; i++) for (let k = 0; k <= 6; k++) busy.push({ x: c.pts[i - 1].x + (c.pts[i].x - c.pts[i - 1].x) * k / 6, y: c.pts[i - 1].y + (c.pts[i].y - c.pts[i - 1].y) * k / 6 });
  const labels = labelPlaces(level.devices, busy, level.board), strips = level.devices.flatMap(d => { const p = labels.get(d.id); return p ? [{ x0: d.x + p.x - p.w / 2, x1: d.x + p.x + p.w / 2, y0: d.y + p.y, y1: d.y + p.y + 27 }] : []; });
  for (const c of level.cables) c.ends.forEach((e, i) => { if (!e.tag) return;
    const run = level.callOut && m.cables.find(x => x.id === c.id)?.pts, spot = tagSpot(e, e.tag, level.board, busy, level.devices, out, scale, strips, run ? walk(i ? [...run].reverse() : run) : undefined);
    // An end that is already made off can go without its tag sooner than cover somebody's terminals.
    if (spot.cost < 120 || m.ends.some(x => !x.landed && x.ref.startsWith(`${c.id}:${i}:`))) out.push({ key: `${c.id}${i}`, text: e.tag, ...spot });
  });
  return { tags: out, labels };
}
const slotOffset = (i: number, n: number, spread: number, fixed: boolean) => fixed ? (i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? -1 : 1)) * spread : (i - (n - 1) / 2) * spread;
function midOf(pts: Pt[]): Pt {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y)); let half = seg.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < seg.length; i++) { if (half <= seg[i]) { const t = seg[i] ? half / seg[i] : 0; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t }; } half -= seg[i]; }
  return pts[0];
}
export function buildModel(level: WiringLevel, inst: Installation, rest: Map<EndRef, Pt>): BoardModel {
  const occ = occupants(inst), strands: StrandModel[] = [], ends: EndTarget[] = [], terms: TermTarget[] = [], controls: ControlTarget[] = [], cables: CableModel[] = [];
  const switching = Object.values(inst.devices).some(d => SWITCH_TYPES.includes(d.spec.type)) && !!level.sleevePalette?.includes('brown');
  const slot = (t: TerminalRef, e: EndRef, from?: Pt) => {
    let p = terminalPos(inst, t); if (!p) return null;
    // A connector is fed from whichever side the wire comes, so it never hooks over and hides its own sleeve.
    if (p.device.type === 'connector' && from && from.y > p.y + 30) p = { ...p, a: 90 };
    const l = occ.get(t) ?? [], i = Math.max(0, l.indexOf(e)), k = slotOffset(i, l.length, p.spread ?? 9, (p.spread ?? 9) > 20);
    return { at: polar(p, p.a + 90, k), a: p.a, nudge: k };
  };
  for (const { spec, csa } of Object.values(inst.cables)) {
    const pts = sheathPoints(spec.ends, spec.path), mid = midOf(pts); cables.push({ id: spec.id, pts, mid });
    spec.ends.forEach((end, ei) => {
      const n = spec.cores.length;
      spec.cores.forEach((core, ci) => {
        const ref = `${spec.id}:${ei}:${core.id}`, t = inst.landings[ref] ?? null, s = t ? slot(t, ref, end) : null;
        const p = polar(end, end.angle + 90, (ci - (n - 1) / 2) * 7), q = s?.at ?? rest.get(ref) ?? polar(end, end.angle, 60);
        strands.push({ id: ref, colour: core.colour, csa, p, pa: s ? end.angle : leaning(end, q), q, qa: s ? s.a : null, droop: s ? 0.55 : 0, end1: ref, loose1: !t, fell: !t && !!level.callOut && !end.landed?.[core.id], at: t ? undefined : 0.7, sleeve1: inst.sleeves[ref], flowKey: `${spec.id}:${core.id}`, flowSign: ei === 0 ? -1 : 1 });
        ends.push({ ref, at: s ? polar(s.at, s.a, 24) : q, landed: t, locked: !!end.locked, name: `${coreWord(core.colour, { kind: spec.kind, sleeve: inst.sleeves[ref], bench: isBench(inst), switching })}${end.tag ? `, ${end.tag}` : ''}` , word: coreWord(core.colour, { kind: spec.kind, sleeve: inst.sleeves[ref], bench: isBench(inst), switching }) });
      });
    });
    if (spec.csaOptions && spec.csaOptions.length > 1) controls.push({ id: `csa:${spec.id}`, kind: 'rating', what: 'csa', cable: spec.id, x: 0, y: 0, w: 110, h: 40, at: mid, name: `Cable size, ${csa} square millimetres. Change it` });
  }
  for (const w of Object.values(inst.wires)) {
    const e0 = wireEnd(w.id, 0), e1 = wireEnd(w.id, 1), a = slot(w.from, e0, terminalPos(inst, w.to) ?? undefined), b = slot(w.to, e1, terminalPos(inst, w.from) ?? undefined); if (!a || !b) continue;
    const wireWord = coreWord(w.colour, { bench: isBench(inst), switching });
    strands.push({ id: w.id, colour: w.colour, csa: w.csa, p: a.at, pa: a.a, q: b.at, qa: b.a, droop: 1, end0: e0, end1: e1, flowKey: w.id, flowSign: 1 });
    ends.push({ ref: e0, at: polar(a.at, a.a, 26), landed: w.from, locked: !!w.locked, name: `${wireWord} wire`, word: wireWord }, { ref: e1, at: polar(b.at, b.a, 26), landed: w.to, locked: !!w.locked, name: `${wireWord} wire`, word: wireWord });
  }
  for (const { spec, state } of Object.values(inst.devices)) {
    const l = layoutOf(spec);
    for (const [id, p] of Object.entries(l.terms)) terms.push({ ref: `${spec.id}.${id}`, at: { x: spec.x + p.x, y: spec.y + p.y }, ...termWords(inst, `${spec.id}.${id}`), a: p.a });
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
  const ax = (c: number, half: number, size: number) => Math.min(Math.max(size + m - half, size * 0.95), Math.max(Math.min(half - m, size * 0.05), c));
  return { k, cx: ax(v.cx, hw, bw), cy: ax(v.cy, hh, bh) };
}
export interface Box { x0: number; y0: number; x1: number; y1: number }
/** Everything worth seeing in a job: accessories with what hangs off them, cable ends, their tags and loose cores. */
export function boundsOf(level: WiringLevel, inst: Installation, m: BoardModel, loads: Map<string, Pt> = new Map()): Box {
  const xs: number[] = [], ys: number[] = [], add = (x0: number, y0: number, x1: number, y1: number) => { xs.push(x0, x1); ys.push(y0, y1); };
  for (const { spec: d } of Object.values(inst.devices)) { const l = layoutOf(d); add(d.x + l.x0, d.y + l.y0 - (d.label ? 30 : 0), d.x + l.x1, d.y + (d.type === 'ceiling-rose' ? 250 : l.y1 + (d.label || d.type === 'consumer-unit' ? 38 : 0))); const s = loads.get(d.id); if (s) add(s.x - 70, s.y - 74, s.x + 70, s.y + 74); }
  for (const c of level.cables) c.ends.forEach(e => { if (e.tag) add(e.x - 45, e.y - 40, e.x + 45, e.y + 40); else add(e.x, e.y, e.x, e.y); });
  for (const e of m.ends) if (!e.landed) add(e.at.x - 22, e.at.y - 22, e.at.x + 22, e.at.y + 22);
  for (const c of m.cables) for (const p of c.pts) add(p.x, p.y, p.x, p.y);
  if (!xs.length) return { x0: 0, y0: 0, x1: level.board.w, y1: level.board.h };
  return { x0: Math.max(0, Math.min(...xs)), y0: Math.max(0, Math.min(...ys)), x1: Math.min(level.board.w, Math.max(...xs)), y1: Math.min(level.board.h, Math.max(...ys)) };
}
/** Fans of loose cores and the accessories: what the opening view tries to keep whole. */
export function pieces(level: WiringLevel, inst: Installation, m: BoardModel): Box[] {
  const out: Box[] = Object.values(inst.devices).map(({ spec: d }) => { const l = layoutOf(d); return { x0: d.x + l.x0, y0: d.y + l.y0, x1: d.x + l.x1, y1: d.y + l.y1 }; });
  for (const c of level.cables) c.ends.forEach((e, i) => { const p = m.ends.filter(x => !x.landed && !x.locked && x.ref.startsWith(`${c.id}:${i}:`)).map(x => x.at); if (!p.length) return; p.push(e); const b = { x0: Math.min(...p.map(q => q.x)) - 16, y0: Math.min(...p.map(q => q.y)) - 16, x1: Math.max(...p.map(q => q.x)) + 16, y1: Math.max(...p.map(q => q.y)) + 16 }; out.push(b, b); });
  return out;
}
/** Below this a finger can't pick one core from the next (90 apart, 44 px each). */
export const FINGER_K = 0.49;
/** The opening view: as big as the parts allow. If a phone would make them too small to grab, start close up on the work instead. */
export function frameFor(b: Box, size: { w: number; h: number }, focus: Pt | null | Box[], whole = false, head = 0, floor = FINGER_K): View {
  if (head) { const v = frameFor(b, { w: size.w, h: size.h - head }, focus, whole, 0, floor); return { ...v, cy: v.cy - head / 2 / v.k }; }
  const pad = Math.min(36, size.w * 0.04), all = Math.min((size.w - pad * 2) / (b.x1 - b.x0), (size.h - pad * 2) / (b.y1 - b.y0), 1.35), k = whole ? all : Math.max(all, floor);
  const mid = (lo: number, hi: number, half: number, f: number | undefined) => hi - lo + (pad * 2) / k <= half * 2 + 1 || f === undefined ? (lo + hi) / 2 : Math.max(lo + half - pad / k, Math.min(hi - half + pad / k, f));
  const hw = size.w / k / 2, hh = size.h / k / 2;
  if (!Array.isArray(focus)) return { k, cx: mid(b.x0, b.x1, hw, focus?.x), cy: mid(b.y0, b.y1, hh, focus?.y) };
  // Can't show it all: find the window that cuts the fewest things in half and shows the most whole ones.
  let best = { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }, top = -Infinity;
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 12; j++) {
    const cx = mid(b.x0, b.x1, hw, b.x0 + (b.x1 - b.x0) * i / 24), cy = mid(b.y0, b.y1, hh, b.y0 + (b.y1 - b.y0) * j / 12); let n = -(i + j) * 0.01;
    for (const f of focus) { const inside = f.x0 >= cx - hw && f.x1 <= cx + hw && f.y0 >= cy - hh && f.y1 <= cy + hh, out = f.x1 < cx - hw || f.x0 > cx + hw || f.y1 < cy - hh || f.y0 > cy + hh; n += inside ? 1 : out ? 0 : -0.4; }
    if (n > top) { top = n; best = { cx, cy }; }
  }
  return { k, ...best };
}
/** Nearest thing within reach. `reach` is in board units. */
export function nearest<T extends { at: Pt }>(list: T[], p: Pt, reach: number, bias: (t: T) => number = () => 0): { t: T; d: number } | null {
  let best: { t: T; d: number } | null = null;
  for (const t of list) { const d = Math.hypot(t.at.x - p.x, t.at.y - p.y) + bias(t); if (d <= reach && (!best || d < best.d)) best = { t, d }; }
  return best;
}
export const inBox = (c: ControlTarget, p: Pt, pad = 0) => Math.abs(p.x - c.at.x) <= c.w / 2 + pad && Math.abs(p.y - c.at.y) <= c.h / 2 + pad;
