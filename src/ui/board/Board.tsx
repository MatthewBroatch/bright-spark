import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPE, type ReactNode } from 'react';
import { MAINS } from '../../shared/lab';
import type { CableSpec, DeviceSpec, LoadSpec, TerminalRef } from '../../shared/types';
import { RatingPlate } from '../lab/parts';
import '../lab/lab.css';
import '../job/notebook.css';
import { hasUpgrade, useGame, useReducedMotion } from '../state/game';
import { sound } from '../audio/sound';
import { ApplianceArt } from './appliances';
import { coreWidth, Screw, sheathWidth, Text, WIRE } from './bits';
import { SHEATH } from './tools';
import { board, tipNow, useBoard } from './boardStore';
import { clearBest, clearView, needsOf, overlays, placeCard } from './clear';
import { DangerArt, dangerBox } from './Danger';
import { wantsIsolation } from '../job/isolationTalk';
import { isolationNow } from '../job/isolationNow';
import { markOf, markSize } from './marks';
import { termWords } from './termWords';
import { DeviceArt, DeviceLabel } from './devices';
import { coachPoint, isWireEnd, nextToLand, parseWireEnd, roomAt } from './edit';
import { Arcs, FxLayer } from './FxLayer';
import { layoutOf, loadSpot, offsetPoints, polar, roundedPath, splitCurve, splitRef, terminalPos, wireCurve, type EndRef, type Pt } from './layout';
import { engine } from '../engine';
import { boundsOf, buildModel, coreWord, clampView, FINGER_K, frameFor, inBox, nearest, pieces, restingPlaces, tagPlaces, type TagModel, type BoardModel, type ControlTarget, type EndTarget, type StrandModel, type TermTarget, type View } from './model';
import { rig } from './camera';
import { curveOf, distTo, pointsOf, strandAt, strandsCrossed } from './pick';
import { RunLayer } from './RunLayer';
import { usePhone } from '../phone/phone';
import { placeLetters } from './letters';
import { Popover, type Choice } from './Popover';
import { Scene } from './Scene';
import { FlowPaths, Strand } from './Strand';
import { strandConfig, strands } from './strands';

type Hit = { k: 'end'; t: EndTarget } | { k: 'term'; t: TermTarget } | { k: 'control'; t: ControlTarget } | { k: 'wire'; id: string } | { k: 'cut'; id: string } | { k: 'device'; d: DeviceSpec } | { k: 'plate'; id: string } | { k: 'cable'; id: string } | { k: 'probe'; which: 'a' | 'b' } | null;
/** The small plate riveted to an appliance. */
function PlateTag({ p: { x, y, load }, k }: { p: { x: number; y: number; load: LoadSpec }; k: number }) {
  return <g transform={`translate(${x} ${y}) rotate(-3) scale(${k})`}><rect x={-50} y={-23} width={104} height={52} rx={6} fill="#3b1c13" opacity=".3" /><rect x={-52} y={-26} width={104} height={52} rx={6} fill="url(#metalCase)" stroke="#4a515e" strokeWidth="2.5" />{[[-45, -19], [45, -19], [-45, 19], [45, 19]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r={2.6} fill="#747c88" />)}<Text x={0} y={0} size={23} weight={800} fill={INK}>{load.watts.toLocaleString('en-GB')} W</Text><Text x={0} y={18} size={16} fill={INK}>{MAINS} V</Text></g>;
}
interface ProbeSpot { ref: string; at: Pt }
const INK = '#14203a';

export interface BoardProps { onDeviceMove?: (id: string, at: Pt) => void; onDeviceTap?: (id: string | null) => void; selectedDevice?: string | null; children?: ReactNode }

export function Board({ onDeviceMove, onDeviceTap, selectedDevice, children }: BoardProps) {
  const s = useBoard();
  const { level, inst } = s, calm = useReducedMotion(), settings = useGame(g => g.save.settings);
  strandConfig.calm = calm;
  const phone = usePhone() && !s.sandbox, staged = s.scene === 'run' || s.scene === 'hold';
  const rest = useMemo(() => restingPlaces(level), [level]);
  const model = useMemo(() => buildModel(level, inst, rest), [level, inst, rest]);
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });
  /** Writing on the board grows on a phone so it stays readable. */
  const big = size.w < 620 ? 1.4 : 1;
  const { tags, labels } = useMemo(() => tagPlaces(level, buildModel(level, engine.createInstallation(level), rest), big), [level, rest, big]);
  const [view, setViewRaw] = useState<View>({ cx: level.board.w / 2, cy: level.board.h / 2, k: 0.5 });
  const viewRef = useRef(view); viewRef.current = view;
  const setView = useCallback((v: View) => { const c = clampView(v, size.w, size.h, level.board.w, level.board.h); viewRef.current = c; setViewRaw(c); }, [size, level]);
  const [cand, setCand] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ ref?: EndRef; from?: TerminalRef } | null>(null);
  /** What a terminal is. `more` is what a second tap would do; `said` is for screen readers when it came from a finger. */
  const [tip, setTip] = useState<{ ref: string; more?: string; said?: boolean } | null>(null);
  const [over, setOver] = useState<EndRef | null>(null), word = useRef<HTMLDivElement>(null);
  /** The wire under the pointer: the one a click, or a right-click, is about to act on. */
  const [aim, setAim] = useState<string | null>(null), trail = useRef<SVGPathElement>(null);
  const [pop, setPop] = useState<{ at: Pt; title: string; choices: Choice[] } | null>(null);
  const [park, setPark] = useState<{ a: Pt; b: Pt } | null>(null);
  const modelRef = useRef(model); modelRef.current = model;

  // ── size and first view
  useLayoutEffect(() => {
    const el = box.current!; const m = () => setSize({ w: Math.max(80, el.clientWidth), h: Math.max(80, el.clientHeight) });
    m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect();
  }, []);
  const spots = useMemo(() => { const ds = level.devices, ends = level.cables.flatMap(c => c.ends.map(e => ({ x: e.x, y: e.y }))), m = new Map<string, Pt>(); for (const d of Object.values(inst.devices)) if (d.spec.props?.load && d.spec.type !== 'appliance') m.set(d.spec.id, loadSpot(level.board, ds.length ? ds : Object.values(inst.devices).map(x => x.spec), ends, ds.find(x => x.id === d.spec.id) ?? d.spec)); return m; }, [level, inst.devices]);
  const plates = useMemo(() => Object.values(inst.devices).flatMap(({ spec: d }) => { const l = d.props?.load, p = spots.get(d.id); return !l ? [] : d.type === 'appliance' ? [{ id: d.id, load: l, x: d.x + 62, y: d.y + 78, box: [d.x - 108, d.y - 40, d.x + 118, d.y + 130] }] : p ? [{ id: d.id, load: l, x: p.x + 34, y: p.y + 62, box: [p.x - 78, p.y - 76, p.x + 92, p.y + 92] }] : []; }), [inst.devices, spots]);
  const framed = useRef(''), fresh = useRef(true);
  /** What Mo is asking for, unless he's been waved away. */
  const mo = useMemo(() => tipNow(s), [s.level, s.log, s.coach, s.quiet, s.guide]); // eslint-disable-line
  /** On a phone held sideways Mo talks down the left, so the work sits to the right of it. */
  const beside = () => (phone && size.w > size.h && mo ? 290 : 0);
  /** Where work starts: as much of the job as fingers allow. On a tall phone it comes in closer, so a wide job isn't a thin strip. */
  const opening = () => {
    if (!phone) { const v = whole(); if (v.k >= FINGER_K) return v; }
    const b = boundsOf(level, inst, model, spots), side = beside(), head = !level.coach?.length || side ? 0 : size.w < 620 ? 150 : 112;
    // A job that nearly fits is better whole, even a touch smaller than fingers would like.
    const across = (size.w - 28) / (b.x1 - b.x0), tall = phone && size.h > size.w, low = Math.min(across, (size.h - 24) / (b.y1 - b.y0)), floor = !tall ? (phone && !side ? (low >= 0.41 ? Math.min(low, FINGER_K) : 0.45) : undefined) : across > FINGER_K * 0.86 ? Math.min(across, FINGER_K) : Math.max(FINGER_K, Math.min(0.62, (size.h - head - 40) / (b.y1 - b.y0)));
    const v = frameFor(b, { w: size.w - side, h: size.h }, s.mark ?? coachAt ?? pieces(level, inst, model), false, head, floor); return { ...v, cx: v.cx - side / 2 / v.k };
  };
  /** On a big screen the zoom buttons take the bottom right corner. If a wire end, screw or plate would sit under them, make room. */
  const whole = (at = size): View => {
    const b = boundsOf(level, inst, model, spots), v = frameFor(b, at, null, true); if (phone || v.k < 0.3) return v;
    const under = (p: Pt, pad: number) => (p.x - v.cx) * v.k + at.w / 2 > at.w - 62 - pad && (p.y - v.cy) * v.k + at.h / 2 > at.h - 164 - pad;
    if (!model.terms.some(t => under(t.at, 22)) && !model.ends.some(t => under(t.at, 14)) && !plates.some(p => under(p, 40))) return v;
    const n = frameFor(b, { w: at.w - 60, h: at.h }, null, true); return { ...n, cx: n.cx + 30 / n.k };
  };
  /** The Shed frames whatever is on its bench. */
  const bench = (): View => {
    const bw = level.board.w, bh = level.board.h;
    const b = Object.values(inst.devices).map(({ spec: d }) => { const l = layoutOf(d), low = d.type === 'ceiling-rose' ? 280 : d.type === 'socket' ? l.y1 + 170 : l.y1; return [d.x + l.x0, d.y + l.y0 - 60, d.x + l.x1, d.y + low]; });
    if (!b.length) return { cx: bw / 2, cy: bh / 2, k: Math.max(Math.min(size.w / bw, size.h / bh), Math.min(0.62, size.h / bh)) };
    const x0 = Math.min(...b.map(q => q[0])), y0 = Math.min(...b.map(q => q[1])), x1 = Math.max(...b.map(q => q[2])), y1 = Math.max(...b.map(q => q[3]));
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.min(0.95, Math.max(0.27, Math.min(size.w / (x1 - x0 + 120), size.h / (y1 - y0 + 100)))) };
  };
  const coachRef = coachPoint(mo ?? undefined, inst), coachAt = useMemo(() => pointOf(coachRef, model, inst.devices), [coachRef, model, inst.devices]);
  /** The wire Mo wants next. Two can go to the same screw, so the pointer alone doesn't tell them apart. */
  const nextWire = mo && typeof mo.until === 'object' && 'land' in mo.until ? nextToLand(mo.until, inst)?.[0] : undefined;
  useLayoutEffect(() => {
    // Not measured yet: a view worked out now would be for the wrong size, and would stick.
    const el = box.current!; if (Math.abs(size.w - el.clientWidth) > 1 && el.clientWidth >= 80) return;
    const key = `${level.id}:${size.w > size.h}`;
    if (staged) { setViewRaw({ ...viewRef.current }); return; }
    if (framed.current === key) { setView(viewRef.current); return; }
    framed.current = key; fresh.current = true; far.current = false;
    setView(s.sandbox ? bench() : opening());
  }, [size, level]); // eslint-disable-line
  // Step back to watch the switch-on, so the thing that lights up is never off screen, then go back to where the player was working.
  const glide = useRef(0), was = useRef<View | null>(null), heading = useRef<View | null>(null), live = useRef({ setView, size }); live.current = { setView, size };
  const glideTo = (to: () => View) => {
    const me = ++glide.current, from = viewRef.current, t0 = performance.now(); heading.current = to(); if (calm) { heading.current = null; live.current.setView(to()); return; }
    const step = (t: number) => { if (glide.current !== me) return; const f = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - f) ** 3, b = to(); live.current.setView({ cx: from.cx + (b.cx - from.cx) * e, cy: from.cy + (b.cy - from.cy) * e, k: from.k * (b.k / from.k) ** e }); if (f < 1) requestAnimationFrame(step); else heading.current = null; };
    requestAnimationFrame(step);
  };
  const steer = () => { glide.current++; was.current = heading.current = null; };
  useEffect(() => {
    if (s.sandbox || s.scene || s.phase !== 'sequence') return;
    const all = () => frameFor(boundsOf(level, inst, model, spots), live.current.size, null, true), v = viewRef.current; if (all().k > v.k * 0.98) return;
    was.current ??= v; glideTo(all);
  }, [s.phase]); // eslint-disable-line
  /** What the player has to get at now: where something went wrong, then what Mo is asking for. */
  const wanted = (): Pt[] => [...(s.mark ? [s.mark] : []), ...(s.danger ? dangerBox(s.danger.at, level.board.w) : []), ...needsOf(mo, coachAt, inst, model)];
  /** This view, or the nearest one where nothing is lying on top of what's wanted. */
  const inTheOpen = (v: View): View => {
    const el = box.current; if (!el) return v; const over = overlays(el), ps = wanted(), low = phone ? Math.min(v.k, 0.4) : Math.max(0.3, v.k * 0.7);
    // Testing on a big screen can mean any screw on the job, so move the lot out from under the meter if they'll go.
    if (s.instrument && !phone && !s.sandbox) { const all = clearView(v, [...ps, ...model.terms.filter(t => inst.devices[splitRef(t.ref)[0]]?.spec.type !== 'supply').map(t => t.at)], size, over, level.board, Math.max(0.3, v.k * 0.8), 18); if (all) return all; }
    return clearBest(v, ps, size, over, level.board, low);
  };
  // Whenever Mo's pointer moves, or something new pops up, make sure it isn't on top of what's needed. Otherwise the player's view is theirs.
  useEffect(() => {
    if (s.scene || s.phase === 'sequence' || (phone && s.phase === 'results') || !['none', 'press', 'dead'].includes(P.current.mode)) return;
    // The tester picks its corner as it opens, so look once it has settled there.
    let on = true; queueMicrotask(() => {
      if (!on) return; const back = s.phase !== 'results' ? was.current : null; if (back) was.current = null;
      const now = back ?? heading.current ?? viewRef.current, to = inTheOpen(now), first = fresh.current; fresh.current = false;
      if (to === viewRef.current || (to === heading.current && !back)) return; if (first) setView(to); else glideTo(() => to);
    });
    return () => { on = false; };
  }, [s.coach, s.guide, coachRef, nextWire, s.quiet, s.said, s.ask, s.instrument, s.note, s.proved, s.phase, s.scene, s.mark, size, level]); // eslint-disable-line
  useEffect(() => { setTip(null); }, [s.phase, s.scene, s.tool, s.proved, s.instrument, level]);
  const reveal = (p: Pt) => { const c = clearBest(viewRef.current, [p], size, box.current ? overlays(box.current) : [], level.board, viewRef.current.k); if (c !== viewRef.current) setView(c); };
  // Looking at the whole job on a phone, the screws are too small to pick between. A tap there goes in closer instead.
  const far = useRef(false), isFar = () => far.current && phone && viewRef.current.k < FINGER_K * 0.9;
  useEffect(() => { const d = selectedDevice && inst.devices[selectedDevice]; if (d) reveal({ x: d.spec.x, y: d.spec.y }); }, [selectedDevice]); // eslint-disable-line
  useEffect(() => {
    if (!s.jolt) return; strands.kick(420); if (calm) return;
    const f = [[0, 0, 0], [-14, 9, -0.7], [12, -8, 0.6], [-9, -7, -0.4], [7, 6, 0.3], [-4, 2, -0.1], [0, 0, 0]].map(([x, y, r]) => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg)` }));
    svg.current?.animate?.(f, { duration: 460, easing: 'ease-out' });
  }, [s.jolt]); // eslint-disable-line

  useEffect(() => {
    rig.now = {
      size: () => ({ w: Math.max(80, box.current!.clientWidth), h: Math.max(80, box.current!.clientHeight) }), view: () => viewRef.current, commit: () => setViewRaw({ ...viewRef.current }), home: opening, all: () => boundsOf(level, inst, model, spots), model: () => modelRef.current,
      paint: v => { const { w, h } = rig.now!.size(); viewRef.current = v; svg.current?.setAttribute('viewBox', `${v.cx - w / v.k / 2} ${v.cy - h / v.k / 2} ${w / v.k} ${h / v.k}`); },
      find: (ref, load) => { const d = inst.devices[ref]?.spec, p = d && load ? spots.get(ref) : null; return p ? { x: (d!.x + p.x) / 2, y: (d!.y + p.y) / 2 } : d ? { x: d.x, y: d.y + (load && d.type === 'ceiling-rose' ? 95 : 0) } : pointOf(ref, model, inst.devices); },
      overview: () => { steer(); const all = frameFor(boundsOf(level, inst, model, spots), size, null, true), out = viewRef.current.k <= all.k * 1.04; far.current = !out; if (!out && phone && all.k < FINGER_K * 0.9) board.toast('Tap where you want to work.'); const to = out ? inTheOpen(opening()) : all; glideTo(() => to); },
      work: () => { steer(); far.current = false; const to = inTheOpen(opening()); glideTo(() => to); },
    };
  });
  useEffect(() => () => { rig.now = null; }, []);

  const toBoard = (cx: number, cy: number): Pt => { const r = box.current!.getBoundingClientRect(), v = viewRef.current; return { x: v.cx + (cx - r.left - size.w / 2) / v.k, y: v.cy + (cy - r.top - size.h / 2) / v.k }; };
  const toScreen = (p: Pt): Pt => ({ x: (p.x - view.cx) * view.k + size.w / 2, y: (p.y - view.cy) * view.k + size.h / 2 });

  // ── rating plates: a small one on every appliance, a big one when it's tapped
  const [plate, setPlate] = useState<string | null>(null), shownPlate = plates.find(p => p.id === plate);
  const plateAt = (p: Pt, tight = false): Hit => { const q = plates.find(({ x, y, box: b }) => tight ? Math.abs(p.x - x) < 60 * big && Math.abs(p.y - y) < 32 * big : p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3]); return q ? { k: 'plate', id: q.id } : null; };

  // ── what is under the finger
  const probeScale = Math.max(0.85, 0.6 / view.k), tool = s.tool;
  const single = s.instrument === 'clamp' || s.instrument === 'socket-tester';
  const probePos = (w: 'a' | 'b'): Pt => {
    const ref = s.probes[w]; if (ref) { const p = probeSpots(model, s.instrument, inst.devices).find(x => x.ref === ref); if (p) return p.at; }
    return park?.[w] ?? { x: view.cx + (w === 'a' ? -70 : 30), y: view.cy + size.h / view.k * 0.12 };
  };
  /** With the power on, snips go back in the pocket and the hand works the switches. */
  const snipping = tool.t === 'snips' && s.phase !== 'sequence' && (!s.powered || !!level.startsLive);
  const wireReach = (touch: boolean) => (touch ? 28 : 18) / viewRef.current.k + 8;
  const hit = (p: Pt, touch: boolean): Hit => {
    if (isFar()) return null;
    const k = viewRef.current.k, m = modelRef.current, reach = Math.min(70, (touch ? 30 : 17) / k + 5);
    if (s.instrument && s.instrument !== 'proving-unit' && !s.proved) for (const w of single ? ['a'] as const : ['a', 'b'] as const) { const q = probePos(w), c = { x: q.x + (w === 'a' ? -26 : 26) * probeScale, y: q.y + 74 * probeScale }; if (Math.abs(p.x - c.x) < 34 * probeScale && Math.abs(p.y - c.y) < 88 * probeScale) return { k: 'probe', which: w }; }
    const ctl = m.controls.find(c => inBox(c, p)) ?? m.controls.find(c => inBox(c, p, 12 / k));
    if (snipping) {
      const x = strandAt(m.strands, p, wireReach(touch), q => !q.loose1); if (x) return { k: 'cut', id: x.id };
      if (ctl) return { k: 'control', t: ctl };
      const c = strandAt(m.strands, p, wireReach(touch)) ? null : m.cables.find(q => distTo(q.pts, p) < 34); return c ? { k: 'cable', id: c.id } : null;
    }
    if (tool.t === 'lock') return ctl ? { k: 'control', t: ctl } : null;
    if (tool.t === 'accuse') {
      for (const d of Object.values(inst.devices)) { const l = layoutOf(d.spec); if (p.x > d.spec.x + l.x0 && p.x < d.spec.x + l.x1 && p.y > d.spec.y + l.y0 && p.y < d.spec.y + l.y1) return { k: 'device', d: d.spec }; }
      let best: { id: string; d: number } | null = null; for (const c of m.cables) { const d = distTo(c.pts, p); if (d < 60 && (!best || d < best.d)) best = { id: c.id, d }; }
      return best ? { k: 'cable', id: best.id } : null;
    }
    // Anywhere along the outer half of a core counts as that core, not just its tip.
    const coreBody = (): EndTarget | null => {
      let best: EndTarget | null = null, bd = wireReach(touch);
      for (const x of m.strands) { if (x.end0) continue; const t = m.ends.find(y => y.ref === x.end1); if (!t || t.locked) continue; const d = distTo(pointsOf(x).slice(11), p) + (t.landed ? 6 : 0); if (d < bd) { bd = d; best = t; } }
      return best;
    };
    // Loose cores win ties and reach further: they are what people come to grab.
    const e = nearest(m.ends, p, Math.max(reach, 34), t => t.locked ? 14 : t.landed ? 0 : -6), t = nearest(m.terms, p, reach);
    if (tool.t === 'sleeve') { const x = nearest(m.ends, p, reach * 1.2, q => q.locked ? 30 : 0); const body = x && x.d < 14 ? null : coreBody(); if (body) return { k: 'end', t: body }; if (x) return { k: 'end', t: x.t }; return ctl ? { k: 'control', t: ctl } : plateAt(p); }
    const preferTerm = !!s.picked || tool.t === 'reel';
    const bestD = Math.min(e?.d ?? 1e9, t?.d ?? 1e9);
    if (ctl && bestD > 15) return { k: 'control', t: ctl };
    if (t && (preferTerm ? (!e || t.d < e.d + 14 || s.picked) : (!e || t.d < e.d))) return { k: 'term', t: t.t };
    if (e) return { k: 'end', t: e.t };
    if (t) return { k: 'term', t: t.t };
    const block = blockAt(p); if (block && s.picked) return { k: 'term', t: block };
    const lc = coreBody(); if (lc) return { k: 'end', t: lc };
    const wire = strandAt(m.strands, p, wireReach(touch), x => !!x.end0); if (wire) return { k: 'wire', id: wire.id };
    if (block && !onDeviceMove) return { k: 'term', t: block };
    const pl = plateAt(p, !!onDeviceMove); if (pl) return pl;
    if (onDeviceMove) for (const d of Object.values(inst.devices).reverse()) { const l = layoutOf(d.spec); if (p.x > d.spec.x + l.x0 && p.x < d.spec.x + l.x1 && p.y > d.spec.y + l.y0 && p.y < d.spec.y + l.y1) return { k: 'device', d: d.spec }; }
    return null;
  };

  /** A connector takes a core anywhere on its body, not only on the screw. */
  const blockAt = (p: Pt) => modelRef.current.terms.find(t => { const d = inst.devices[splitRef(t.ref)[0]]?.spec; if (d?.type !== 'connector') return false; const l = layoutOf(d); return p.x > d.x + l.x0 - 8 && p.x < d.x + l.x1 + 8 && p.y > d.y + l.y0 - 8 && p.y < d.y + l.y1 + 8; }) ?? null;
  const endOf = (e: EndRef) => modelRef.current.ends.find(x => x.ref === e)?.landed;
  /** Which wire that means, if any. */
  const aimOf = (h: Hit, p: Pt): StrandModel | null => {
    const m = modelRef.current, of = (e?: EndRef) => m.strands.find(x => !x.loose1 && (x.end0 === e || x.end1 === e)) ?? null; if (s.instrument || s.phase === 'sequence' || (s.powered && !level.startsLive)) return null;
    if (!h) return tool.t === 'lock' || tool.t === 'accuse' ? null : strandAt(m.strands, p, wireReach(false), x => !x.loose1 && !m.ends.find(e => e.ref === x.end1)?.locked);
    if (h.k === 'cut' || h.k === 'wire') return m.strands.find(x => x.id === h.id) ?? null;
    if (h.k === 'end') return h.t.locked ? null : of(h.t.ref);
    return h.k === 'term' && tool.t === 'hand' ? of(lastOccupant(h.t.ref)?.ref) : null;
  };
  /** One cut, or a run of them that undo as one. False once something says no. */
  const cutting = useRef({ any: false, no: false });
  const cut = (ids: string[], at: Pt) => { const c = cutting.current; for (const id of ids) { if (c.no) return; const r = board.cut(id, at, c.any); if (r === 'cut') c.any = true; else if (r === 'refused') c.no = true; } };
  const cutOnce = (id: string, at: Pt) => { cutting.current = { any: false, no: false }; cut([id], at); setAim(null); setTip(null); setOver(null); };
  const showTip = (h: Hit, more?: string, said = false) => {
    setTip(h?.k === 'term' ? { ref: h.t.ref, more, said } : null);
    setOver(h?.k === 'end' ? h.t.ref : null);
  };
  /** The screw under a finger. A wire that's in it may be what was hit, but the screw is what was meant. */
  const screwAt = (h: Hit, at: Pt): TermTarget | null => {
    if (h?.k === 'term') return h.t; if (h && !(h.k === 'end' && h.t.landed)) return null;
    const t = nearest(modelRef.current.terms, at, Math.min(70, 30 / viewRef.current.k + 5))?.t ?? null; return t && (!h || (h.k === 'end' && h.t.landed === t.ref)) ? t : null;
  };
  const lastOccupant = (t: TerminalRef) => [...model.ends].reverse().find(e => e.landed === t && !e.locked);

  /** Several wires on one screw: ask which, sooner than hand over whichever went in last. */
  const which = (t: TermTarget): boolean => {
    const all = model.ends.filter(e => e.landed === t.ref && !e.locked); if (all.length < 2) return false;
    setTip(null); setPop({ at: t.at, title: 'Which one do you want?', choices: all.map((e, i) => ({ label: all.some((o, n) => n !== i && o.name === e.name) ? `${e.name} (${i + 1})` : e.name, on: false, pick: () => { if (board.mayGrab(e.ref)) board.pick({ kind: 'end', ref: e.ref }); } })) }); return true;
  };
  const choose = (c: ControlTarget) => {
    const at = c.at;
    if (c.what === 'csa') { const cb = inst.cables[c.cable!]; setPop({ at, title: 'Pick a cable off the van', choices: cb.spec.csaOptions!.map(v => ({ label: `${v} mm²`, on: cb.csa === v, size: v, pick: () => board.csa(c.cable!, v) })) }); }
    else if (c.what === 'fuse') { const d = inst.devices[c.device!]; setPop({ at, title: 'Which fuse?', choices: (d.spec.props?.fuseOptions ?? []).map(v => ({ label: `${v} A`, on: d.state.fuse === v, pick: () => board.fuse(c.device!, v) })) }); }
    else { const d = inst.devices[c.device!], w = d.spec.props!.ways!.find(x => x.id === c.way)!; setPop({ at, title: `${w.label}: which breaker?`, choices: (w.ratingOptions ?? []).map(v => ({ label: `${v} A`, on: (d.state.ratings[w.id] ?? w.rating) === v, pick: () => board.rating(c.device!, w.id, v) })) }); }
  };
  /** Tap to place: first one probe, then the other, then start a fresh pair. */
  const tapProbe = (p: Pt, touch: boolean) => {
    const n = nearest(probeSpots(modelRef.current, s.instrument, inst.devices), p, s.instrument === 'socket-tester' ? 150 : 40 / viewRef.current.k); if (!n) return;
    const { a, b } = s.probes, ref = n.t.ref;
    // "Move the other probe to earth": both are on this thing already, so one stays put and the other moves.
    if (!single && a && b && ref !== a && ref !== b) {
      const of = (r: string) => { const [d, t] = splitRef(r), i = t.lastIndexOf('.'); return `${d}.${t.slice(0, Math.max(0, i))}`; };
      if ([a, b, ref].every(r => !r.includes(':')) && of(a) === of(ref) && of(b) === of(ref)) {
        /* the Loop screw in a rose is live as well */ const last = (r: string) => { const t = r.slice(r.lastIndexOf('.') + 1); return level.callOut && t === 'LOOP' ? 'L' : t; }, pair = (r: string) => ({ LN: 'dead-ln', EL: 'dead-le', EN: 'dead-ne' } as Record<string, string>)[[last(r), last(ref)].sort().join('')];
        const todo = new Set(s.instrument === 'voltage-indicator' && wantsIsolation(level) ? isolationNow(level, s.log).report.steps.filter(x => !x.done).map(x => x.id as string) : []);
        const stay = [a, b].sort((x, y) => Number(todo.has(pair(y))) - Number(todo.has(pair(x))) || Number(last(y) === 'L') - Number(last(x) === 'L'))[0];
        if (touch) setTip(null); board.probe(stay === a ? 'b' : 'a', ref); return;
      }
    }
    if (touch) setTip(model.terms.some(t => t.ref === ref) ? { ref, said: true } : null);
    if (single || !a) board.probe('a', ref); else if (!b) { if (ref !== a) board.probe('b', ref); } else { board.probe('b', null); board.probe('a', ref); }
  };
  const tap = (h: Hit, at: Pt = P.current.at, touch = false) => {
    setPop(null); setPlate(null); const picked = s.picked;
    if (isFar()) { steer(); far.current = false; sound.tick(); const k = Math.max(0.62, opening().k), to = clampView({ k, cx: at.x, cy: at.y }, size.w, size.h, level.board.w, level.board.h); glideTo(() => to); return; }
    if (s.instrument && s.instrument !== 'proving-unit' && h?.k !== 'control') { /* a probe lying over the next screw along isn't what a tap is for */ if (h?.k !== 'probe' || nearest(probeSpots(model, s.instrument, inst.devices), at, (touch ? 28 : 16) / viewRef.current.k + 5)) tapProbe(at, touch); return; }
    if (h?.k === 'plate') { sound.relay(); setTip(null); setPlate(h.id === plate ? null : h.id); return; }
    // There is no hovering with a finger, so with nothing in hand the first tap on a screw says what it is. A wire already in it takes a second tap.
    const screw = touch && !picked ? screwAt(h, at) : null;
    if (screw && (!h || tool.t === 'hand')) {
      const o = lastOccupant(screw.ref), free = !s.powered || !!level.startsLive;
      if (!o || !free || tip?.ref !== screw.ref || !tip.more) { sound.tick(); showTip({ k: 'term', t: screw }, o && free ? `${model.ends.filter(e => e.landed === screw.ref && !e.locked).length > 1 ? 'Tap again to pick one up' : `Tap again to pick up the ${o.word.split(/[:,]/)[0].toLowerCase()} ${isWireEnd(o.ref) ? 'wire' : 'core'}`}` : undefined, true); return; }
      if (which(screw)) return;
    }
    if (!h) { board.pick(null); board.selectWire(null); setTip(null); onDeviceTap?.(null); return; }
    if (h.k === 'control') {
      const c = h.t; setTip(null);
      if (tool.t === 'lock') { if (c.what === 'way') board.lock(c.device!, c.way!); else board.toast('Lock the breaker that feeds the job.'); return; }
      if (c.what === 'csa' || c.what === 'fuse' || (c.what === 'rating')) { if (s.powered && !level.startsLive) board.toast('Switch off before you change that.'); else choose(c); return; }
      board.operate(c.device!, c.way, c.what === 'switch' ? 'switch' : c.what === 'main' ? 'main' : c.what === 'rcd' ? 'rcd' : 'way'); return;
    }
    if (h.k === 'cut') { cutOnce(h.id, at); return; }
    if (snipping && (h.k === 'end' || h.k === 'term')) { const x = h.k === 'end' ? h.t : lastOccupant(h.t.ref); if (x?.landed) cutOnce(isWireEnd(x.ref) ? parseWireEnd(x.ref)[0] : x.ref, x.at); return; }
    if (h.k === 'wire') { board.selectWire(s.wireSel === h.id ? null : h.id); return; }
    if (h.k === 'device') { if (tool.t === 'accuse') board.accuse(h.d.id); else onDeviceTap?.(h.d.id); return; }
    if (h.k === 'cable' && snipping) { board.toast('The cable itself stays. Snip a core where it meets its terminal.'); return; }
    if (h.k === 'cable') { board.accuse(h.id); return; }
    if (h.k === 'probe') return;
    if (tool.t === 'sleeve') { if (h.k === 'end') board.sleeve(h.t.ref, tool.colour); return; }
    if (picked?.kind === 'end') { const to = h.k === 'term' ? h.t.ref : h.t.landed; if (h.k === 'end' && h.t.ref === picked.ref) board.pick(null); else if (to) { board.land(picked.ref, to); setTip(null); } else if (h.k === 'end' && board.mayGrab(h.t.ref)) board.pick({ kind: 'end', ref: h.t.ref }); return; }
    if (picked?.kind === 'term') { const to = h.k === 'term' ? h.t.ref : h.t.landed; if (to === picked.ref) board.pick(null); else if (to) { board.wire(picked.ref, to); setTip(null); } return; }
    if (h.k === 'term') {
      if (tool.t === 'reel') { if (board.mayWire(h.t.ref)) board.pick({ kind: 'term', ref: h.t.ref }); showTip(h, undefined, touch); return; }
      if (which(h.t)) return; const o = lastOccupant(h.t.ref); showTip(h); if (o && board.mayGrab(o.ref)) board.pick({ kind: 'end', ref: o.ref }); return;
    }
    // On the wire itself means that wire. On the head of a shared screw could mean any of them.
    const on = h.t.landed && model.terms.find(t => t.ref === h.t.landed); if (on && Math.hypot(at.x - on.at.x, at.y - on.at.y) < 15 && which(on)) return;
    if (board.mayGrab(h.t.ref)) { board.pick({ kind: 'end', ref: h.t.ref }); showTip(h); }
  };

  // ── pointers
  const P = useRef<{ mode: 'none' | 'press' | 'pan' | 'drag' | 'draft' | 'aim' | 'probe' | 'device' | 'pinch' | 'cut' | 'dead'; hit: Hit; sx: number; sy: number; v0: View; at: Pt; touch: boolean; snap: string | null; near: string | null; long?: ReturnType<typeof setTimeout>; pts: Map<number, Pt>; d0: number; m0: Pt; off: Pt; last: Pt; edge: number }>({ mode: 'none', hit: null, sx: 0, sy: 0, v0: view, at: { x: 0, y: 0 }, touch: false, snap: null, near: null, pts: new Map(), d0: 0, m0: { x: 0, y: 0 }, off: { x: 0, y: 0 }, last: { x: 0, y: 0 }, edge: 0 });
  const dragKey = (h: Hit): [string, 0 | 1] => { if (h?.k !== 'end') return ['draft', 1]; return isWireEnd(h.t.ref) ? parseWireEnd(h.t.ref) : [h.t.ref, 1]; };

  /** Straight out with it: right-click cuts whatever wire is lit up. */
  const rightCut = (e: RPE) => {
    if (s.instrument || tool.t === 'lock' || tool.t === 'accuse' || P.current.pts.size) return;
    const at = toBoard(e.clientX, e.clientY), x = aimOf(hit(at, false), at) ?? strandAt(modelRef.current.strands, at, wireReach(false), q => !q.loose1); if (x) cutOnce(x.id, at);
  };
  /** A swipe with the snips: everything it crosses, as it crosses it. */
  const slash = (from: Pt, to: Pt) => {
    const now = performance.now(), l = streak.current; if (!l.length) l.push({ ...from, t: now }); l.push({ ...to, t: now }); while (l.length > 2 && now - l[0].t > 130) l.shift();
    trail.current?.setAttribute('d', `M${l.map(q => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}`);
    cut(strandsCrossed(modelRef.current.strands.filter(x => !x.loose1), from, to, 5).map(x => x.id), to);
  };
  const streak = useRef<Array<Pt & { t: number }>>([]), endSlash = () => { streak.current = []; trail.current?.removeAttribute('d'); };
  const down = (e: RPE) => {
    if (e.pointerType === 'mouse' && !(e.target as Element).closest('[data-ui]') && (e.button === 2 || (e.button === 0 && e.ctrlKey && /Mac/.test(navigator.platform)))) { rightCut(e); return; }
    if (e.button > 0 || (e.target as Element).closest('[data-ui]')) return;
    const q = P.current; try { box.current!.setPointerCapture(e.pointerId); } catch { /* that finger has already gone */ } q.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (q.pts.size === 2) { cancelDrag(); const [a, b] = [...q.pts.values()]; q.mode = 'pinch'; q.d0 = Math.hypot(a.x - b.x, a.y - b.y); q.m0 = toBoard((a.x + b.x) / 2, (a.y + b.y) / 2); q.v0 = viewRef.current; return; }
    if (q.pts.size > 2) return;
    const touch = e.pointerType !== 'mouse', at = toBoard(e.clientX, e.clientY), h = hit(at, touch);
    Object.assign(q, { mode: 'press', hit: h, sx: e.clientX, sy: e.clientY, v0: viewRef.current, at, touch, snap: null, near: null, last: { x: e.clientX, y: e.clientY } });
    if (h?.k === 'term' && tool.t !== 'reel') { const o = lastOccupant(h.t.ref); if (o) q.hit = { k: 'end', t: o }; }
    if (h?.k === 'device') q.off = { x: h.d.x - at.x, y: h.d.y - at.y };
    if (h?.k === 'probe') { const p = probePos(h.which); q.off = { x: p.x - at.x, y: p.y - at.y }; }
    if (pop) setPop(null); if (plate && h?.k !== 'plate') setPlate(null);
    clearTimeout(q.long); if (!touch) return; setOver(null);
    // With something in hand, say where it's about to go while the finger is still down. Slide to change your mind.
    if (s.picked && !s.instrument && (h?.k === 'term' || (h?.k === 'end' && h.t.landed))) { setTip(null); q.mode = 'aim'; carry(); return; }
    q.long = setTimeout(() => { if (q.mode === 'press') { const t = screwAt(h, at); showTip(t ? { k: 'term', t } : h, undefined, true); if (h?.k === 'term' || h?.k === 'end') q.mode = 'dead'; } }, 480);
  };
  const cancelDrag = () => { const q = P.current; if (q.mode === 'cut') endSlash(); if (q.mode === 'drag' || q.mode === 'draft') { const [k, i] = dragKey(q.hit); strands.drag(k, i, null); setDrag(null); } setCand(null); cancelAnimationFrame(q.edge); q.edge = 0; q.snap = q.near = null; };

  const begin = () => {
    const q = P.current, h = q.hit; clearTimeout(q.long); setTip(null); setOver(null);
    if (snipping) { q.mode = 'cut'; cutting.current = { any: false, no: false }; q.off = q.at; setAim(null); return; }
    if (h?.k === 'end' && tool.t !== 'sleeve' && tool.t !== 'lock' && tool.t !== 'accuse') { if (!board.mayGrab(h.t.ref)) { q.mode = 'dead'; return; } board.pick(null); sound.pick(); q.mode = 'drag'; setDrag({ ref: h.t.ref }); return; }
    if (h?.k === 'term' && tool.t === 'reel') { if (!board.mayWire(h.t.ref)) { q.mode = 'dead'; return; } board.pick(null); sound.pick(); q.mode = 'draft'; setDrag({ from: h.t.ref }); return; }
    if (h?.k === 'probe') { q.mode = 'probe'; return; }
    if (h?.k === 'device' && onDeviceMove && !s.powered) { q.mode = 'device'; return; }
    q.mode = 'pan'; q.v0 = viewRef.current;
  };
  const carry = () => {
    const q = P.current, raw = toBoard(q.last.x, q.last.y), k = viewRef.current.k, m = modelRef.current;
    if (q.mode === 'cut') { slash(q.off, raw); q.off = raw; return; }
    if (q.mode === 'device' && q.hit?.k === 'device') { onDeviceMove?.(q.hit.d.id, { x: Math.round((raw.x + q.off.x) / 10) * 10, y: Math.round((raw.y + q.off.y) / 10) * 10 }); return; }
    if (q.mode === 'probe' && q.hit?.k === 'probe') {
      const w = q.hit.which, p = { x: raw.x + q.off.x, y: raw.y + q.off.y }, n = nearest(probeSpots(m, s.instrument, inst.devices), p, Math.max(30, 26 / k));
      setPark(o => ({ a: probePos('a'), b: probePos('b'), ...o, [w]: p })); board.probe(w, n?.t.ref ?? null); return;
    }
    const aiming = q.mode === 'aim', p = { x: raw.x, y: raw.y - (q.touch && !aiming ? 44 / k : 0) }, own = aiming ? (s.picked?.kind === 'end' ? s.picked.ref : undefined) : q.hit?.k === 'end' ? q.hit.t.ref : undefined, from = aiming ? (s.picked?.kind === 'term' ? s.picked.ref : null) : q.hit?.k === 'term' ? q.hit.t.ref : null;
    const near = Math.max(30, (q.touch ? 34 : 28) * (hasUpgrade('strippers') ? 1.4 : 1) / k), cur = useBoard.getState().inst;
    const free = (t: TermTarget) => t.ref !== from && roomAt(cur, t.ref, own), block = blockAt(p), n = nearest(m.terms, p, near, t => free(t) ? 0 : 999) ?? (block && free(block) ? { t: block, d: 0 } : null);
    // A full one still says its name, and that it's full.
    const id = n?.t.ref ?? null, by = id ?? nearest(m.terms, p, near, t => t.ref === from ? 999 : 0)?.t.ref ?? (block && block.ref !== from ? block.ref : null), [key, i] = dragKey(q.hit);
    q.snap = id; if (by !== q.near) { q.near = by; setCand(by); if (id) sound.hover(); }
    if (aiming) return;
    if (word.current) putWord(word.current, toScreen(p), size);
    strands.drag(key, i, n ? { x: n.t.at.x * 0.86 + p.x * 0.14, y: n.t.at.y * 0.86 + p.y * 0.14 } : p);
  };
  const edgePan = () => {
    const q = P.current; if (q.mode !== 'drag' && q.mode !== 'draft' && q.mode !== 'probe' && q.mode !== 'device') { q.edge = 0; return; }
    const r = box.current!.getBoundingClientRect(), z = q.touch ? 46 : 20, f = (v: number, lo: number, hi: number) => v < lo + z ? -(lo + z - v) / z : v > hi - z ? (v - hi + z) / z : 0;
    const dx = f(q.last.x, r.left, r.right), dy = f(q.last.y, r.top, r.bottom);
    if (dx || dy) { const v = viewRef.current; setView({ ...v, cx: v.cx + Math.max(-1, Math.min(1, dx)) * 9 / v.k, cy: v.cy + Math.max(-1, Math.min(1, dy)) * 9 / v.k }); carry(); }
    q.edge = requestAnimationFrame(edgePan);
  };
  const move = (e: RPE) => {
    const q = P.current;
    if (!q.pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && !s.instrument) { const at = toBoard(e.clientX, e.clientY), h = hit(at, false), a = aimOf(h, at)?.id ?? null; if (a !== aim) setAim(a); if (snipping) { if (tip) setTip(null); if (over) setOver(null); return; } if (h?.k === 'term' || h?.k === 'end') { if (h.k === 'term' ? tip?.ref !== h.t.ref : over !== h.t.ref) showTip(h); } else { if (tip) setTip(null); if (over) setOver(null); } } return; }
    q.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); q.last = { x: e.clientX, y: e.clientY };
    if (q.mode === 'pinch' || q.mode === 'pan') steer();
    if (q.mode === 'pinch') { if (q.pts.size < 2) return; const [a, b] = [...q.pts.values()], r = box.current!.getBoundingClientRect(), k = q.v0.k * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, q.d0), mx = (a.x + b.x) / 2 - r.left - size.w / 2, my = (a.y + b.y) / 2 - r.top - size.h / 2; const kk = clampView({ ...q.v0, k }, size.w, size.h, level.board.w, level.board.h).k; setView({ k, cx: q.m0.x - mx / kk, cy: q.m0.y - my / kk }); return; }
    if (q.mode === 'press' && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > (q.touch ? 9 : 5)) { begin(); if (!q.edge) q.edge = requestAnimationFrame(edgePan); }
    if (q.mode === 'pan') setView({ ...q.v0, cx: q.v0.cx - (e.clientX - q.sx) / q.v0.k, cy: q.v0.cy - (e.clientY - q.sy) / q.v0.k });
    else if (q.mode !== 'press' && q.mode !== 'dead' && q.mode !== 'none') carry();
  };
  const up = (e: RPE) => {
    const q = P.current; if (!q.pts.delete(e.pointerId)) return; clearTimeout(q.long);
    const mode = q.mode; if (mode === 'pinch') { if (!q.pts.size) q.mode = 'none'; return; }
    const { snap, near } = q, h = q.hit; cancelDrag(); q.mode = 'none';
    if (e.type === 'pointercancel') return;
    if (mode === 'press') { tap(h, q.at, q.touch); return; }
    if (mode === 'aim') { const full = near && !snap ? modelRef.current.terms.find(t => t.ref === near) : null, c = s.picked; if (snap && c) { if (c.kind === 'term') board.wire(c.ref, snap); else if (endOf(c.ref) === snap) board.pick(null); else board.land(c.ref, snap); } else if (full && c && full.ref === (c.kind === 'term' ? c.ref : endOf(c.ref))) board.pick(null); else if (full) { board.toast('No room. That terminal is full.'); sound.tickBad(); } return; }
    if (mode === 'drag' && h?.k === 'end') { if (snap) board.land(h.t.ref, snap); else if (h.t.landed) board.land(h.t.ref, null); else sound.drop(); }
    if (mode === 'draft' && h?.k === 'term') { if (snap) board.wire(h.t.ref, snap); else sound.drop(); }
  };
  useEffect(() => { const el = box.current!; const w = (e: WheelEvent) => { e.preventDefault(); steer(); const v = viewRef.current; if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) { const p = toBoard(e.clientX, e.clientY), k = clampView({ ...v, k: v.k * Math.exp(-e.deltaY * 0.0014) }, size.w, size.h, level.board.w, level.board.h).k; setView({ k, cx: p.x - (p.x - v.cx) * v.k / k, cy: p.y - (p.y - v.cy) * v.k / k }); } else setView({ ...v, cx: v.cx + (e.deltaX || e.deltaY) / v.k }); }; el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w); }, [setView, size, level]); // eslint-disable-line
  const zoom = (f: number) => { steer(); const v = viewRef.current; setView({ ...v, k: v.k * f }); };

  // ── keyboard: every terminal, end and control is a real button
  const key = (e: KeyboardEvent, h: Hit, at: Pt) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tap(h, at); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && h?.k === 'end' && h.t.landed) { e.preventDefault(); if (board.mayGrab(h.t.ref)) board.land(h.t.ref, null); return; }
    const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key]; if (!dir) return;
    e.preventDefault(); let best: Element | null = null, c = Infinity;
    for (const el of box.current!.querySelectorAll<SVGGElement>('[data-at]')) { const [x, y] = el.dataset.at!.split(',').map(Number), dx = x - at.x, dy = y - at.y, f = dx * dir[0] + dy * dir[1], side = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); if (f < 6) continue; const k = f + side * 2.2; if (k < c) { c = k; best = el; } }
    (best as SVGGElement | null)?.focus();
  };
  const focusable = (id: string, at: Pt, label: string, h: Hit, r = 21) => <g key={id} role="button" tabIndex={0} aria-label={label} data-at={`${at.x},${at.y}`} data-id={id} className="kb" transform={`translate(${at.x} ${at.y})`} onKeyDown={e => key(e, h, at)} onClick={() => tap(h, at)} onFocus={e => { if (e.currentTarget.matches(':focus-visible')) { reveal(at); showTip(h); } }}><circle r={r} /></g>;

  // ── drawing
  const lit = s.sol ? Math.min(1, Math.max(0, ...Object.entries(s.sol.devices).filter(([id]) => ['ceiling-rose', 'light', 'bulb-lv'].includes(inst.devices[id]?.spec.type)).map(([, r]) => r.level))) : 0;
  const busy = drag || s.picked, moving = drag?.ref ?? (s.picked?.kind === 'end' ? s.picked.ref : undefined), fromTerm = drag?.from ?? (s.picked?.kind === 'term' ? s.picked.ref : undefined);
  const flowing = s.flow && s.sol, amps = (k: string) => s.sol?.coreAmps[k] ?? 0;
  const pal = level.wirePalette?.[s.tool.t === 'reel' ? s.tool.i : 0];
  const draft = drag?.from ? terminalPos(inst, drag.from) : null;
  const wsel = s.wireSel ? model.strands.find(x => x.id === s.wireSel) : null;
  const tipT = tip && model.terms.find(t => t.ref === tip.ref), candT = cand ? model.terms.find(t => t.ref === cand) : null;
  const torch = hasUpgrade('torch'), spread = useMemo(() => (settings.wireLetters ? placeLetters(model) : null), [settings.wireLetters, model]);
  const aimS = aim && !drag ? model.strands.find(x => x.id === aim && !x.loose1) : undefined, aimed = aimS && { id: aimS.id, locked: !!model.ends.find(e => e.ref === aimS.end1)?.locked };
  // One word tag at a time: the core in the hand, else the one pointed at.
  const wordRef = moving ?? over, wordEnd = wordRef ? model.ends.find(e => e.ref === wordRef) : undefined;
  const wordAxis = wordEnd && !wordEnd.landed ? inst.cables[wordEnd.ref.split(':')[0]]?.spec.ends[Number(wordEnd.ref.split(':')[1])] : undefined;
  const wordOut = wordAxis && wordEnd ? polar({ x: 0, y: 0 }, Math.atan2(wordEnd.at.y - wordAxis.y, wordEnd.at.x - wordAxis.x) * 180 / Math.PI, 1) : undefined;
  const inHand = drag || s.picked, wireFrom = drag?.from ?? (s.picked?.kind === 'term' && cand ? s.picked.ref : undefined), candFull = !!candT && !roomAt(inst, candT.ref, moving), finger = P.current.touch;
  const wordOf = wireFrom && pal ? { at: terminalPos(inst, wireFrom)!, text: coreWord(pal.colour, { bench: Object.values(inst.devices).some(d => d.spec.type === 'battery') }), colour: pal.colour } : wordEnd ? { at: wordEnd.at, text: wordEnd.word, colour: inst.cables[wordEnd.ref.split(':')[0]]?.spec.cores.find(c => c.id === wordEnd.ref.split(':')[2])?.colour ?? inst.wires[wordEnd.ref.split('#')[0]]?.colour ?? 'bare' } : null;

  return (
    <div ref={box} className={`board${drag ? ' dragging' : ''}`} data-tool={tool.t === 'snips' && !snipping ? 'hand' : tool.t} data-aim={aimed ? (aimed.locked ? 'no' : over ? 'end' : 'wire') : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={e => { if (e.pointerType !== 'mouse') return; setTip(null); setOver(null); setAim(null); }} onContextMenu={e => { if (!(e.target as Element).closest('[data-ui]')) e.preventDefault(); }}>
      <svg ref={svg} className={phone || big > 1 ? 'marked' : undefined} viewBox={`${view.cx - size.w / view.k / 2} ${view.cy - size.h / view.k / 2} ${size.w / view.k} ${size.h / view.k}`} role="group" aria-label={`Wiring board: ${level.title}`}>
        <Scene scene={level.board.scene} w={level.board.w} h={level.board.h} drop={phone && size.h > size.w ? 1300 : 0} />
        <rect x={-2000} y={-4000} width={5200} height={9400} fill="#0b1330" className="dimmer" opacity={s.dim ? 0.56 - lit * 0.4 : 0} />
        <Cables model={model} s={s} flow={!!flowing || !!s.trace} amps={s.trace ? () => 0 : amps} />
        {Object.values(inst.devices).map(({ spec, state }) => {
          const res = s.sol?.devices[spec.id], spot = spots.get(spec.id), sel = selectedDevice === spec.id, l = layoutOf(spec);
          return <g key={spec.id} transform={`translate(${spec.x} ${spec.y})`} data-device={spec.id}>
            {sel && <rect x={l.x0 - 12} y={l.y0 - 12} width={l.x1 - l.x0 + 24} height={l.y1 - l.y0 + 24} rx={18} fill="none" stroke="#fff94a" strokeWidth="6" strokeDasharray="16 10" />}
            {spot && <LoadArt spec={spec} at={{ x: spot.x - spec.x, y: spot.y - spec.y }} level={res?.level ?? 0} caseLive={res?.caseLive && !level.callOut} />}
            <DeviceArt spec={spec} state={level.callOut && state.blown ? { ...state, blown: false } : state} res={res} hot={level.callOut ? undefined : s.powered} /><DeviceLabel spec={spec} at={labels.get(spec.id)} />
            {res?.caseLive && s.powered && !spot && !level.callOut && <Arcs r={Math.min(130, (l.x1 - l.x0) / 2 + 10)} />}
          </g>;
        })}
        <g>{model.terms.map(t => <g key={t.ref} transform={`translate(${t.at.x} ${t.at.y})`}><circle r={17} fill="url(#brass)" stroke="#5b3f12" strokeWidth="2" /><circle r={11} fill="#33230a" /></g>)}</g>
        {/* Under the wires: a plate must never hide the end of a core. */}
        <g pointerEvents="none">{plates.map(p => <PlateTag key={p.id} p={p} k={big} />)}</g>
        <g>{tags.map(t => <Tag key={t.key} t={t} k={big} />)}</g>
        <g>{model.cables.map(({ id }) => { const c = inst.cables[id]; return c.spec.ends.map((e, i) => <SheathEnd key={id + i} x={e.x} y={e.y} angle={e.angle} csa={c.csa} kind={c.spec.kind} />); })}</g>
        {model.strands.map(x => <Strand key={x.id} id={x.id} colour={x.colour} csa={x.csa} p={x.p} pa={x.pa} q={x.q} qa={x.qa} droop={x.droop} sleeve1={x.sleeve1} bare1={x.loose1 && !x.fell} picked={moving !== undefined && (moving === x.end1 || moving === x.end0) || s.wireSel === x.id || (torch && x.loose1 && !level.callOut)} hot={aimed?.id === x.id && !aimed.locked} amps={flowing ? amps(x.flowKey) * x.flowSign : undefined} letters={settings.wireLetters} at={spread?.get(x.id) ?? x.at} patterns={settings.wirePatterns} />)}
        {s.trace && <RunLayer trace={s.trace} />}
        {draft && pal && <Strand id="draft" colour={pal.colour} csa={pal.csa} p={draft} pa={draft.a} q={draft} qa={null} droop={1} bare1 />}
        <g pointerEvents="none">{model.terms.map(t => <g key={t.ref} transform={`translate(${t.at.x} ${t.at.y})`}><Screw x={0} y={0} r={10.5} rot={model.ends.filter(e => e.landed === t.ref).length * 110 + (t.at.x * 7) % 60} fill="url(#brass)" /></g>)}</g>
        <g>{model.controls.filter(c => c.what === 'csa' || c.what === 'rating' || c.what === 'fuse').map(c => <ChoicePill key={c.id + (c.device ?? '')} c={c} csa={c.cable ? inst.cables[c.cable].csa : undefined} />)}</g>
        {busy && <g pointerEvents="none">{model.terms.map(t => { const ok = t.ref !== fromTerm && roomAt(inst, t.ref, moving); return ok ? <circle key={t.ref} cx={t.at.x} cy={t.at.y} r={cand === t.ref ? 31 : 23} className={`halo${cand === t.ref ? ' on' : ''}`} /> : null; })}</g>}
        {s.picked?.kind === 'term' && (() => { const t = model.terms.find(x => x.ref === fromTerm); return t ? <circle cx={t.at.x} cy={t.at.y} r={28} className="halo on" /> : null; })()}
        {s.mark?.cable && <path d={roundedPath(model.cables.find(c => c.id === s.mark!.cable)!.pts)} className="traced" pointerEvents="none" />}
        {s.mark && <g transform={`translate(${s.mark.x} ${s.mark.y})`} className="coachring" pointerEvents="none"><circle r={52} /><circle r={52} /></g>}
        {coachAt && !s.mark && s.phase !== 'sequence' && !s.scene && !drag && <g transform={`translate(${coachAt.x} ${coachAt.y})`} className="coachring" pointerEvents="none"><circle r={36} /><circle r={36} /></g>}
        <g pointerEvents="none">{model.terms.map(t => { const [id, end] = splitRef(t.ref), m = markOf(inst.devices[id].spec, end, phone || big > 1 ? markSize(view.k) : undefined); return m && <text key={t.ref} x={t.at.x + m.x} y={t.at.y + m.y + m.size * 0.37} fontSize={m.size} fontWeight={800} textAnchor="middle" className="tlabel" fill={m.dark ? '#fff' : INK} stroke={m.dark ? '#1d222c' : '#f6f2e9'} strokeWidth="5" paintOrder="stroke">{m.text}</text>; })}</g>
        <FxLayer fx={s.fx} />
        {s.danger && <DangerArt d={s.danger} boardW={level.board.w} />}
        <path ref={trail} className="slash" />
        {s.instrument && s.instrument !== 'proving-unit' && !s.proved && (single ? ['a'] as const : ['b', 'a'] as const).map(w => <Probe key={w} which={w} at={probePos(w)} k={probeScale} kind={s.instrument!} on={!!s.probes[w]} base={{ x: view.cx, y: view.cy + size.h / view.k / 2 + 30 }} />)}
        <g className="kbs">
          {model.ends.filter(e => !e.locked).map(e => focusable(`e:${e.ref}`, e.at, `${e.name}, ${e.landed ? `in ${termWords(inst, e.landed).name}` : level.callOut ? 'near its screw' : 'loose'}`, { k: 'end', t: e }))}
          {model.terms.map(t => focusable(`t:${t.ref}`, t.at, `${t.name}, ${t.where || inst.devices[splitRef(t.ref)[0]].spec.type.replace(/-/g, ' ')}. ${t.text} ${level.callOut ? '' : (n => (n ? `${n} ${n > 1 ? 'wires' : 'wire'} in it.` : 'Empty.'))(model.ends.filter(e => e.landed === t.ref).length)}`, { k: 'term', t }))}
          {model.controls.map(c => focusable(`c:${c.device ?? c.cable}.${c.id}`, c.at, c.name, { k: 'control', t: c }, 40))}
          {plates.map(p => focusable(`p:${p.id}`, p, `Rating plate on the ${p.load.name}. Have a look`, { k: 'plate', id: p.id }, 40))}
        </g>
      </svg>
      {s.flash > 0 && !calm && <div key={s.flash} className="flash" aria-hidden="true" />}
      {tip && tipT && !drag && !candT && <Card className="tip" role="tooltip" at={toScreen(tipT.at)} size={size} finger={tip.said} keep={() => wanted().map(toScreen)}><b>{tipT.name}</b><span>{tipT.text}{tipT.where && ` (${tipT.where})`}</span>{tip.more && <em>{tip.more}</em>}</Card>}
      <div className="sr" role="status">{candT && inHand ? `${candT.name}. ${candFull ? 'No room left.' : candT.text}` : tip?.said && tipT ? `${tipT.name}. ${tipT.text} ${tip.more ?? ''}` : ''}</div>
      {wordOf && !(inHand && candT) && <div className="coreword" ref={el => { word.current = el; if (el && !drag) putWord(el, toScreen(wordOf.at), size, wordOut); }} data-ui><i style={{ background: WIRE[wordOf.colour].stripe ? `linear-gradient(135deg, ${WIRE[wordOf.colour].base} 50%, ${WIRE[wordOf.colour].stripe} 50%)` : WIRE[wordOf.colour].base }} />{wordOf.text}</div>}
      {inHand && candT && <Card className={`tip snap${candFull ? ' full' : ''}`} at={toScreen(candT.at)} size={size} finger={finger} keep={() => []}>{wordOf && <em>{wordOf.text}</em>}<b>{candT.name}</b><span>{candFull ? 'No room left in this one.' : candT.text}</span></Card>}
      {shownPlate && !pop && <div className="platecard" data-ui role="dialog" aria-label={`Rating plate: ${shownPlate.load.name}`} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setPlate(null); } }}><RatingPlate load={shownPlate.load} /><button className="btn" autoFocus onClick={() => { sound.tick(); setPlate(null); }}>Got it</button></div>}
      {pop && <Popover at={toScreen(pop.at)} size={size} title={pop.title} choices={pop.choices} close={() => setPop(null)} />}
      {wsel && !drag && (() => { const c = curveOf(wsel), p = toScreen(splitCurve(c, 0.5)[0].d); return <button className="btn small snip" data-ui style={{ left: Math.max(60, Math.min(size.w - 60, p.x)), top: Math.max(40, p.y - 14) }} onClick={() => board.snip(wsel.id)}>Snip it out</button>; })()}
      {!phone && <div className="zoom" data-ui><button aria-label="Zoom in" onClick={() => zoom(1.35)}>+</button><button aria-label="Zoom out" onClick={() => zoom(1 / 1.35)}>−</button><button aria-label={s.sandbox ? 'See the whole bench' : 'See the whole job'} onClick={() => { steer(); setView(s.sandbox ? bench() : whole()); }}><Whole /></button></div>}
      {children}
    </div>
  );
}

/** The word tag sits just above the core, inside the board, and follows the hand without a redraw. */
const putWord = (el: HTMLElement, p: Pt, s: { w: number; h: number }, out?: Pt) => {
  const hw = el.offsetWidth / 2, h = el.offsetHeight; let x = p.x, y = p.y < 64 ? p.y + 26 : p.y - 24 - h;
  // A loose core points somewhere: carry on that way, past the tip, so the tag never lands on its neighbours.
  if (out) { x = p.x + out.x * (hw + 16); y = p.y + out.y * (h / 2 + 18) - h / 2; if (x - hw < 6 || x + hw > s.w - 6) { x = p.x; y = out.y < 0 ? p.y - h - 18 : p.y + 18; } }
  el.style.transform = `translate(${Math.max(hw + 6, Math.min(s.w - hw - 6, x))}px, ${Math.max(6, Math.min(s.h - h - 6, y))}px) translateX(-50%)`;
};
/** What a screw is, on a small card beside it: measured first, then put wherever it covers nothing that matters. */
function Card({ at, size, finger, keep, children, ...rest }: { at: Pt; size: { w: number; h: number }; finger?: boolean; keep: () => Pt[]; children: ReactNode; className: string; role?: string }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const e = el.current!, b = e.closest<HTMLElement>('.board')!, p = placeCard(at, { w: e.offsetWidth, h: e.offsetHeight }, size, overlays(b), keep(), !!finger); e.style.left = `${p.x}px`; e.style.top = `${p.y}px`; });
  return <div ref={el} data-ui {...rest}>{children}</div>;
}
/** A coach mark can point at a terminal, a core end, a device or a cable. */
export function pointOf(ref: string | undefined, m: BoardModel, devices: Record<string, { spec: DeviceSpec }>): Pt | null {
  if (!ref) return null;
  const e = m.ends.find(x => x.ref === ref) ?? m.terms.find(x => x.ref === ref); if (e) return e.at;
  const c = m.controls.find(x => x.device && `${x.device}.${x.way ?? x.id}` === ref); if (c) return c.at;
  const d = devices[ref]; if (d) {
    // What Mo means by a board is the breaker you can change, and by an appliance the plate with its watts on.
    const r = m.controls.filter(x => x.device === ref && x.what === 'rating'); if (r.length === 1) return r[0].at; if (d.spec.type === 'appliance' && d.spec.props?.load) return { x: d.spec.x + 62, y: d.spec.y + 78 };
    const k = m.controls.find(x => x.device === ref && x.what === 'switch'); return k?.at ?? { x: d.spec.x, y: d.spec.y }; }
  return m.cables.find(x => x.id === ref)?.mid ?? null;
}
/** Places a probe can touch. */
function probeSpots(m: BoardModel, inst: string | null, devices: Record<string, { spec: DeviceSpec }>): ProbeSpot[] {
  if (inst === 'socket-tester') return Object.values(devices).filter(d => d.spec.type === 'socket').map(d => ({ ref: `${d.spec.id}.L`, at: { x: d.spec.x, y: d.spec.y + 30 } }));
  if (inst === 'clamp') return [...m.ends.map(e => ({ ref: e.ref.includes('#') ? parseWireEnd(e.ref)[0] : e.ref, at: e.at })), ...m.cables.map(c => ({ ref: c.id, at: c.mid }))];
  return [...m.terms.map(t => ({ ref: t.ref, at: t.at })), ...m.ends.filter(e => !e.landed).map(e => ({ ref: e.ref, at: e.at }))];
}

export const Whole = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function Cables({ model, s, flow, amps }: { model: BoardModel; s: ReturnType<typeof useBoard.getState>; flow: boolean; amps: (k: string) => number }) {
  return <g fill="none" strokeLinecap="round">{model.cables.map(({ id, pts }) => {
    const { spec, csa } = s.inst.cables[id], single = spec.kind === 'single', w = single ? coreWidth(csa) + 3 : sheathWidth(csa), hidden = spec.surface === false, d = roundedPath(pts);
    const [base, dark] = single ? [WIRE[spec.cores[0].colour].base, WIRE[spec.cores[0].colour].dark] : SHEATH[spec.kind], warm = s.warm.has(id), n = spec.cores.length;
    return <g key={id} strokeLinecap="butt">
      {hidden ? <><path d={d} stroke="#fff" strokeWidth={w + 30} opacity=".22" transform="translate(2 3)" /><path d={d} stroke="#a96f5b" strokeWidth={w + 25} /><path d={d} stroke="#8d5746" strokeWidth={w + 25} opacity=".5" transform="translate(-2 -3)" /><path d={d} stroke="#bd8570" strokeWidth={w + 14} /></>
        : <path d={d} stroke="#5b2f22" strokeWidth={w} opacity=".3" transform="translate(5 9)" />}
      <g opacity={flow ? 0.35 : hidden ? 0.86 : 1}><path d={d} stroke={dark} strokeWidth={w + 3} /><path d={d} stroke={base} strokeWidth={w} /><path d={d} stroke="#fff" strokeWidth={w * 0.22} opacity=".4" transform={`translate(${-w * 0.14} ${-w * 0.18})`} /></g>
      {warm && <path d={d} stroke="#ff5a1f" strokeWidth={w * 0.8} className="warm" />}
      {flow && spec.cores.map((c, i) => { const o = roundedPath(offsetPoints(pts, (i - (n - 1) / 2) * 11)), k = WIRE[c.colour]; return <g key={c.id} strokeLinecap="round"><path d={o} stroke={k.dark} strokeWidth={9} /><path d={o} stroke={k.base} strokeWidth={6.5} />{k.stripe && <path d={o} stroke={k.stripe} strokeWidth={2.4} />}<FlowPaths d={o} amps={amps(`${id}:${c.id}`)} /></g>; })}
    </g>;
  })}</g>;
}
const SheathEnd = ({ x, y, angle, csa, kind }: { x: number; y: number; angle: number; csa: number; kind: CableSpec['kind'] }) => { if (kind === 'single') return null; const w = sheathWidth(csa), [b, d] = SHEATH[kind]; return <g transform={`translate(${x} ${y}) rotate(${angle})`}><path d={`M-26 ${-w / 2}H4V${w / 2}H-26Z`} fill={b} stroke={d} strokeWidth="1.5" /><ellipse cx={4} rx={5} ry={w / 2 + 0.5} fill={d} /><ellipse cx={4.5} rx={3} ry={w / 2 - 4} fill="#4a4f59" /></g>; };
function Tag({ t: { x, y, w, hook: h, text }, k }: { t: TagModel; k: number }) {
  const hole = { x: x + Math.max(-w / 2 + 10, Math.min(w / 2 - 10, h.x - x)), y }, edge = Math.abs(hole.x - x) > w / 2 - 14;
  return <g pointerEvents="none"><path d={`M${h.x} ${h.y}Q${(h.x + hole.x) / 2} ${(h.y + hole.y) / 2 + 10} ${hole.x} ${edge ? y : y + (h.y > y ? 14 : -14) * k}`} stroke="#f4f5f7" strokeWidth="2.5" fill="none" /><g transform={`rotate(${h.x > x ? -2 : 2} ${x} ${y})`}><rect x={x - w / 2 + 3} y={y - 16 * k + 4} width={w} height={32 * k} rx={4} fill="#3b1c13" opacity=".25" /><rect x={x - w / 2} y={y - 16 * k} width={w} height={32 * k} rx={4} fill="#fdfdfb" stroke="#c4c0b8" />{edge && <circle cx={hole.x} cy={y} r={4} fill="#b98370" />}<Text x={x + (edge ? (hole.x > x ? -6 : 6) : 0)} y={y + 7 * k} size={19 * k} fill={INK} weight={400} font="Kalam, cursive">{text}</Text></g></g>;
}
const ChoicePill = ({ c, csa }: { c: ControlTarget; csa?: number }) => c.what === 'csa'
  ? <g transform={`translate(${c.at.x} ${c.at.y})`}><rect x={-56} y={-19} width={112} height={38} rx={19} fill="#fff94a" stroke={INK} strokeWidth="3" /><Text x={-8} y={7} size={19} fill={INK}>{csa} mm²</Text><path d="M34-4l7 8 7-8" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
  : <g transform={`translate(${c.at.x} ${c.at.y})`}><rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx={7} fill="none" stroke="#fff94a" strokeWidth="4" /><rect x={-c.w / 2} y={-c.h / 2} width={c.w} height={c.h} rx={7} fill="none" stroke={INK} strokeWidth="1.5" /><g transform={`translate(${c.w / 2 - 2} ${c.h / 2 - 2})`}><circle r={11} fill="#fff94a" stroke={INK} strokeWidth="2.5" /><path d="M-4.5-2l4.5 5 4.5-5" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" /></g></g>;

function LoadArt({ spec, at, level, caseLive }: { spec: DeviceSpec; at: Pt; level: number; caseLive?: boolean }) {
  const l = spec.props!.load!, from = spec.type === 'plug-13a' ? { x: 0, y: 112 } : { x: spec.props?.gangs === 2 ? -78 : 0, y: 88 }, k = wireCurve(from, 90, { x: at.x, y: at.y + (at.y > from.y ? -40 : 40) }, at.y > from.y ? -90 : 90, undefined, 0.8);
  const d = `M${k.a.x} ${k.a.y}C${k.b.x} ${k.b.y} ${k.c.x} ${k.c.y} ${k.d.x} ${k.d.y}`;
  return <g><path d={d} fill="none" stroke="#0b0c0f" strokeWidth="13" /><path d={d} fill="none" stroke="#3a3e47" strokeWidth="8" /><g transform={`translate(${at.x} ${at.y})`}><ellipse cy={66} rx={62} ry={10} fill="#5b2f22" opacity=".25" /><ApplianceArt art={l.art} name={l.name} on={level > 0.3} level={level} />{caseLive && <Arcs r={84} />}</g></g>;
}
function Probe({ which, at, k, kind, on, base }: { which: 'a' | 'b'; at: Pt; k: number; kind: string; on: boolean; base: Pt }) {
  const sx = which === 'a' ? -1 : 1, tail = { x: at.x + sx * 44 * k, y: at.y + 158 * k }, col = which === 'a' ? 'url(#red)' : 'url(#black)';
  return <g pointerEvents="none"><path d={`M${tail.x} ${tail.y}Q${tail.x + sx * 40} ${(tail.y + base.y) / 2 + 60} ${base.x + sx * 30} ${base.y}`} fill="none" stroke="#14203a" strokeWidth={9 * k} opacity=".9" />
    <g transform={`translate(${at.x} ${at.y}) scale(${k})`}>
      {kind === 'clamp' ? <g><path d="M-8-30a30 30 0 1 0 16 0" fill="none" stroke={INK} strokeWidth="17" /><path d="M-8-30a30 30 0 1 0 16 0" fill="none" stroke="#dc3127" strokeWidth="11" /><g transform="rotate(16)"><rect x={-22} y={30} width={44} height={122} rx={12} fill="url(#black)" stroke={INK} strokeWidth="3" /><rect x={-15} y={56} width={30} height={22} rx={3} fill="#c4d8b8" /></g></g>
        : kind === 'socket-tester' ? <g><rect x={-46} y={-20} width={92} height={110} rx={16} fill="#fff94a" stroke={INK} strokeWidth="4" /><rect x={-34} y={-4} width={68} height={30} rx={5} fill={INK} /><Text x={0} y={62} size={15} fill={INK}>SOCKET</Text></g>
          : <g transform={`rotate(${sx * -17})`}><path d="M0 0L-3 34H3Z" fill="#e4e8ee" stroke={INK} strokeWidth="2" /><path d="M-8 32H8L13 52V146q0 8-8 8H-5q-8 0-8-8V52Z" fill={col} stroke={INK} strokeWidth="3" /><path d="M-17 52H17" stroke={INK} strokeWidth="8" strokeLinecap="round" /><path d="M-9 74H9M-9 86H9M-9 98H9M-9 110H9" stroke="#fff" strokeWidth="3" opacity=".35" />{on && <circle r={9} fill="none" stroke="#fff94a" strokeWidth="4" />}</g>}
    </g></g>;
}
