/**
 * Where the power goes when you switch on, as a route the camera can follow. Pure.
 * Everything comes from the engine's own volts and amps, so a wrong circuit stops exactly where it really stops.
 */
import type { DeviceSpec, DeviceState, Goal, Installation, SimEvent, Solution, TerminalRef, WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { applyStep, energiseSteps, goalDevices, setDevice, switchSteps, type Step } from './edit';
import { offsetPoints, splitCurve, splitRef, terminalPos, wireCurve, type Pt } from './layout';
import type { BoardModel, StrandModel } from './model';

/** One conductor, end 0 to end 1. A null end is loose. */
export interface Edge { key: string; a: TerminalRef | null; b: TerminalRef | null; pts: Pt[]; len: number }
/** Power moving along a conductor, drawn in the direction it travels. Times are distances from the source. */
export interface Run { key: string; pts: Pt[]; len: number; t0: number; t1: number; amps: number; /** on its way back from a load */ home: boolean; from: TerminalRef; to: TerminalRef | null }
export interface Stop { at: Pt; t: number; ref: TerminalRef | null; /** a loose core end */ loose: boolean }
export interface Trace { runs: Run[]; loads: Array<{ device: string; t: number }>; switches: Array<{ device: string; t: number }>; stops: Stop[]; source: Pt; /** when the last load is reached, or the power runs out */ peak: number; end: number }

const EPS = 0.0005, HOP = 70, CLICK = 190;
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
export const lengthOf = (p: Pt[]) => p.slice(1).reduce((n, q, i) => n + dist(p[i], q), 0);
/** The point a given share of the way along, 0 to 1. */
export function along(p: Pt[], f: number): Pt {
  let left = lengthOf(p) * Math.max(0, Math.min(1, f));
  for (let i = 1; i < p.length; i++) { const d = dist(p[i - 1], p[i]); if (d && left <= d) { const t = left / d; return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t }; } left -= d; }
  return p[p.length - 1];
}
/** The same rounded corners the sheath is drawn with, as points. */
function rounded(pts: Pt[], r = 26): Pt[] {
  const out = [pts[0]], mix = (p: Pt, q: Pt, t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i], l1 = dist(pts[i - 1], c) || 1, l2 = dist(c, pts[i + 1]) || 1, k = Math.min(r, l1 / 2, l2 / 2), s = mix(c, pts[i - 1], k / l1), e = mix(c, pts[i + 1], k / l2);
    for (let q = 0; q <= 5; q++) out.push(mix(mix(s, c, q / 5), mix(c, e, q / 5), q / 5));
  }
  return [...out, pts[pts.length - 1]];
}
const strandPts = (x: StrandModel): Pt[] => { const c = wireCurve(x.p, x.pa, x.q, x.qa, undefined, x.droop); return Array.from({ length: 13 }, (_, i) => splitCurve(c, i / 12)[0].d); };

export function edgesOf(inst: Installation, m: BoardModel): Edge[] {
  const by = new Map(m.strands.map(s => [s.id, s])), out: Edge[] = [];
  for (const { id, pts } of m.cables) {
    const { cores } = inst.cables[id].spec;
    cores.forEach((c, i) => {
      const s0 = by.get(`${id}:0:${c.id}`), s1 = by.get(`${id}:1:${c.id}`); if (!s0 || !s1) return;
      const p = [...strandPts(s0).reverse(), ...rounded(offsetPoints(pts, (i - (cores.length - 1) / 2) * 11)), ...strandPts(s1)];
      out.push({ key: `${id}:${c.id}`, a: inst.landings[s0.id] ?? null, b: inst.landings[s1.id] ?? null, pts: p, len: lengthOf(p) });
    });
  }
  for (const w of Object.values(inst.wires)) { const s = by.get(w.id); if (s) { const p = strandPts(s); out.push({ key: w.id, a: w.from, b: w.to, pts: p, len: lengthOf(p) }); } }
  return out;
}

const pair = (t: string, a: string, b: string) => (t === a ? [b] : t === b ? [a] : []);
/** Which of an accessory's own terminals this one is joined to inside, as things are switched now. */
export function inside({ spec, state }: { spec: DeviceSpec; state: DeviceState }, t: string): { to: string[]; load?: boolean; click?: boolean; /** straight through the thing itself and home: what it uses for its own keep */ own?: string[] } {
  switch (spec.type) {
    case 'switch-lv': return { to: state.on ? pair(t, 'A', 'B') : [], click: true };
    case 'switch-1way': case 'pull-cord': return { to: state.on ? pair(t, 'COM', 'L1') : [], click: true };
    case 'switch-smart': return { to: state.on ? pair(t, 'L', 'OUT') : [], click: true, own: pair(t, 'L', 'N') };
    case 'switch-2way': return { to: pair(t, 'COM', state.on ? 'L2' : 'L1'), click: true };
    case 'switch-intermediate': return { to: [...pair(t, 'A1', state.on ? 'B2' : 'B1'), ...pair(t, 'A2', state.on ? 'B1' : 'B2')], click: true };
    case 'fcu': case 'dp-switch': case 'cooker-switch': return { to: state.on ? [...(state.blown ? [] : pair(t, 'IN.L', 'OUT.L')), ...pair(t, 'IN.N', 'OUT.N')] : [], click: true };
    case 'consumer-unit': {
      if (!state.on) return { to: [] };
      if (t === 'IN.L') return { to: (spec.props?.ways ?? []).filter(w => w.kind !== 'spare' && state.ways[w.id]?.on).map(w => `${w.id}.L`), click: true };
      return { to: t.endsWith('.N') && t !== 'IN.N' ? ['IN.N'] : [] };
    }
    case 'ceiling-rose': return { to: state.blown ? [] : pair(t, 'SL', 'N'), load: true };
    case 'light': return { to: state.blown ? [] : pair(t, 'L', 'N'), load: true };
    case 'bulb-lv': case 'resistor': return { to: state.blown ? [] : pair(t, 'A', 'B'), load: true };
    case 'appliance': case 'socket': return { to: spec.props?.load && !state.blown ? pair(t, 'L', 'N') : [], load: true };
    default: return { to: [] };
  }
}

/** Where the push comes from: the meter if it's on the board, else each breaker that's on, a battery's plus, or a plug's line pin. */
export function sourcesOf(inst: Installation): TerminalRef[] {
  const ds = Object.values(inst.devices), of = (t: string) => ds.filter(d => d.spec.type === t);
  const sup = of('supply'); if (sup.length) return sup.map(d => `${d.spec.id}.L`);
  const cus = of('consumer-unit'); if (cus.length) return cus.flatMap(d => inside(d, 'IN.L').to.map(t => `${d.spec.id}.${t}`));
  return [...of('battery').map(d => `${d.spec.id}.+`), ...of('plug-13a').map(d => `${d.spec.id}.L`)];
}

interface Walk { t: number; via?: { run: Run; from: TerminalRef } | { from: TerminalRef }; home: boolean }
const refOf = (d: string, t: string) => `${d}.${t}`;

/** Follow the current out and home, and, if `reach` is set, follow the volts to wherever they give up. */
export function flowTrace(inst: Installation, m: BoardModel, sol: Solution, opts: { /** show how far the power got, current or not */ reach?: boolean; /** devices that only need to be live, with nothing plugged in */ want?: Iterable<string> } = {}): Trace {
  const edges = edgesOf(inst, m), src = sourcesOf(inst), at = new Map<TerminalRef, Walk>(), runs = new Map<string, Run>(), loads = new Map<string, number>(), switches = new Map<string, number>(), left = new Map<TerminalRef, number>();
  const seen = (d: string, t: number, into: Map<string, number>) => { if (!into.has(d)) into.set(d, t); };
  const walk = (starts: Array<[TerminalRef, Walk]>, next: (e: Edge, from: TerminalRef) => { to: TerminalRef | null; amps: number } | null, hop: (from: TerminalRef, to: TerminalRef) => boolean) => {
    const open = new Map<TerminalRef, Walk>(starts), done = new Set<TerminalRef>();
    while (open.size) {
      const [ref, w] = [...open].reduce((a, b) => (b[1].t < a[1].t ? b : a)); open.delete(ref); if (done.has(ref)) continue; done.add(ref); if (!at.has(ref)) at.set(ref, w);
      const go = (to: TerminalRef, n: Walk) => { const o = open.get(to); if (!done.has(to) && (!o || n.t < o.t)) open.set(to, n); };
      for (const e of edges) {
        if (e.a !== ref && e.b !== ref || runs.has(e.key)) continue; const n = next(e, ref); if (!n) continue;
        const run: Run = { key: e.key, pts: e.a === ref ? e.pts : [...e.pts].reverse(), len: e.len, t0: w.t, t1: w.t + e.len, amps: Math.abs(n.amps), home: w.home, from: ref, to: n.to };
        runs.set(e.key, run); left.set(ref, w.t); if (n.to) go(n.to, { t: run.t1, via: { run, from: ref }, home: w.home });
      }
      const [d, t] = splitRef(ref), dev = inst.devices[d]; if (!dev) continue; const i = inside(dev, t);
      if (i.load && i.to.length && !w.home) seen(d, w.t, loads);
      // A smart switch is both: a way through to the lamp, and a small load of its own.
      if (i.own?.length && !w.home) { seen(d, w.t, loads); for (const o of i.own) { const to = refOf(d, o); if (hop(ref, to)) { left.set(ref, w.t); go(to, { t: w.t + HOP, via: { from: ref }, home: true }); } } }
      if (i.load && w.home) continue;
      for (const o of i.to) { const to = refOf(d, o); if (!hop(ref, to)) continue; if (i.click) seen(d, w.t + CLICK / 2, switches); left.set(ref, w.t); go(to, { t: w.t + (i.click ? CLICK : HOP), via: { from: ref }, home: w.home || !!i.load }); }
    }
  };
  walk(src.map(r => [r, { t: 0, home: false }]), (e, from) => { const i = sol.coreAmps[e.key] ?? 0, out = e.a === from ? i : -i; return out > EPS ? { to: e.a === from ? e.b : e.a, amps: i } : null; }, () => true);

  const unfed = () => { for (const d of [...loads.keys()]) if (!sol.devices[d]?.working) loads.delete(d); }; unfed();
  const missing = [...(opts.want ?? [])].filter(d => sol.devices[d]?.working && !loads.has(d) && inst.devices[d]?.spec.type !== 'consumer-unit'), stops: Stop[] = [];
  if (opts.reach || missing.length) {
    const before = new Set(runs.keys()), v0 = Math.max(0, ...src.map(r => Math.abs(sol.volts[r] ?? 0))), hot = (r: TerminalRef) => v0 > 0 && Math.abs((sol.volts[r] ?? 0)) > v0 * 0.94;
    const starts = [...at].filter(([r, w]) => !w.home && hot(r)); at.clear(); left.clear(); for (const r of before) left.set(runs.get(r)!.from, runs.get(r)!.t0);
    walk(starts, (e, from) => { const to = e.a === from ? e.b : e.a; return !to || hot(to) ? { to, amps: 0 } : null; }, (_, to) => hot(to));
    if (opts.reach) {
      for (const r of runs.values()) if (!before.has(r.key) && !r.to) stops.push({ at: r.pts[r.pts.length - 1], t: r.t1, ref: null, loose: true });
      for (const [r, w] of at) if (!left.has(r)) { const p = terminalPos(inst, r); if (p) stops.push({ at: p, t: w.t, ref: r, loose: false }); }
    } else {
      // Only the way to the sockets we care about.
      const keep = new Set<string>(); for (const [r] of at) { if (!missing.includes(splitRef(r)[0])) continue; let q: TerminalRef | undefined = r; const been = new Set<string>(); while (q && !been.has(q)) { been.add(q); const via: Walk['via'] = at.get(q)?.via; if (via && 'run' in via) keep.add(via.run.key); q = via?.from; } }
      for (const k of [...runs.keys()]) if (!before.has(k) && !keep.has(k)) runs.delete(k);
      for (const d of missing) { const t = Math.min(...[...at].filter(([r]) => splitRef(r)[0] === d).map(([, w]) => w.t)); if (Number.isFinite(t)) seen(d, t, loads); }
    }
  }
  // Loads the walk brushed past but that nothing is flowing through don't count as fed.
  unfed();
  return finish(inst, [...runs.values()], loads, switches, stops, src);
}
function finish(inst: Installation, runs: Run[], loads: Map<string, number>, switches: Map<string, number>, stops: Stop[], src: TerminalRef[]): Trace {
  const list = [...loads].map(([device, t]) => ({ device, t })), last = Math.max(0, ...list.map(l => l.t), ...stops.map(s => s.t)), end = Math.max(last, ...runs.map(r => r.t1));
  return { runs, loads: list, switches: [...switches].map(([device, t]) => ({ device, t })), stops: stops.sort((a, b) => b.t - a.t), source: sourceAt(inst, src), peak: last || end, end };
}
/** The middle of whatever starts it all, so the camera opens on the breaker, the battery or the plug. */
export function sourceAt(inst: Installation, src = sourcesOf(inst)): Pt {
  const on = src.map(r => terminalPos(inst, r)).filter(p => !!p), d = Object.values(inst.devices).find(x => ['supply', 'consumer-unit', 'battery', 'plug-13a'].includes(x.spec.type)) ?? Object.values(inst.devices)[0];
  if (on.length && d?.spec.type === 'consumer-unit') return { x: on.reduce((n, p) => n + p!.x, 0) / on.length, y: d.spec.y + 10 };
  return d ? { x: d.spec.x, y: d.spec.y } : { x: 0, y: 0 };
}

/** The shortest way through the copper to one of these places: how a fault current gets there. */
export function routeTo(inst: Installation, m: BoardModel, targets: TerminalRef[]): Trace {
  const edges = edgesOf(inst, m), src = sourcesOf(inst), aim = new Set(targets), at = new Map<TerminalRef, { t: number; run?: Run; from?: TerminalRef; click?: string }>(src.map(r => [r, { t: 0 }])), done = new Set<TerminalRef>(); let hit: TerminalRef | null = null;
  for (;;) {
    let ref: TerminalRef | null = null; for (const [r, w] of at) if (!done.has(r) && (ref === null || w.t < at.get(ref)!.t)) ref = r;
    if (ref === null) break; done.add(ref); if (aim.has(ref)) { hit = ref; break; }
    const t = at.get(ref)!.t, go = (to: TerminalRef, n: { t: number; run?: Run; from: TerminalRef; click?: string }) => { if (!done.has(to) && n.t < (at.get(to)?.t ?? Infinity)) at.set(to, n); };
    for (const e of edges) { const to = e.a === ref ? e.b : e.b === ref ? e.a : null; if (to) go(to, { t: t + e.len, from: ref, run: { key: e.key, pts: e.a === ref ? e.pts : [...e.pts].reverse(), len: e.len, t0: t, t1: t + e.len, amps: 60, home: false, from: ref, to } }); }
    const [d, k] = splitRef(ref), dev = inst.devices[d]; if (dev) { const i = inside(dev, k); for (const o of i.to) go(refOf(d, o), { t: t + HOP, from: ref, click: i.click ? d : undefined }); }
  }
  const runs: Run[] = [], switches = new Map<string, number>(); let q = hit ?? undefined;
  while (q) { const w = at.get(q)!; if (w.run) runs.unshift(w.run); if (w.click) switches.set(w.click, w.t - HOP / 2); q = w.from; }
  return finish(inst, runs, new Map(), switches, [], src);
}

const HARD = new Set<SimEvent['kind']>(['bang', 'mcb-trip', 'rcd-trip', 'fuse-blown', 'main-fuse-blown', 'bulb-blown']);
export interface Plan {
  /** origin steps to act out, one clunk each */ steps: Step[];
  /** the board once they're done, with the switches where the player left them */ base: Installation;
  /** everything on */ on: Installation;
  sol: Solution; trace: Trace;
  /** what stopped the show, if something did */ halt: SimEvent[];
  /** trouble that doesn't switch anything off: hot cables, live cases */ soft: SimEvent[];
}
/** Work the whole switch-on out ahead of time, so the camera knows where it's going. */
export function planRun(level: WiringLevel, inst: Installation, modelOf: (i: Installation) => BoardModel): Plan {
  const all = energiseSteps(inst), steps: Step[] = [], want = goalDevices(level), solve = (i: Installation) => { const s = engine.solve(i); return { s, hard: s.events.filter(e => HARD.has(e.kind)) }; };
  let now = inst, base = inst, r = solve(now);
  const stop = (): Plan => ({ steps, base, on: now, sol: r.s, halt: r.s.events, soft: [], trace: routeTo(now, modelOf(now), targetsOf(r.hard, now, want)) });
  if (r.hard.length) return stop();
  for (const st of all) { now = applyStep(now, st); steps.push(st); base = now; r = solve(now); if (r.hard.length) return stop(); }
  const sw = switchSteps(now); for (const st of sw) { now = applyStep(now, st); r = solve(now); if (r.hard.length) return stop(); }
  // With two or three switches on one light, all "on" can mean off. Leave the light on if it can be.
  if (sw.length && want.size && ![...want].some(d => r.s.devices[d]?.working)) { const alt = setDevice(now, sw[sw.length - 1].device, { on: false }), a = solve(alt); if (!a.s.events.length && [...want].some(d => a.s.devices[d]?.working)) { now = alt; r = a; } }
  const broken = [...want].some(d => !r.s.devices[d]?.working);
  return { steps, base, on: now, sol: r.s, halt: [], soft: r.s.events, trace: flowTrace(now, modelOf(now), r.s, { reach: broken, want }) };
}
function targetsOf(ev: SimEvent[], inst: Installation, want: Set<string>): TerminalRef[] {
  const bang = ev.find(e => e.kind === 'bang'); if (bang?.kind === 'bang') return [bang.at];
  const bulb = ev.find(e => e.kind === 'bulb-blown'), ids = bulb?.kind === 'bulb-blown' ? [bulb.device] : [...want].filter(d => inst.devices[d]?.spec.type !== 'consumer-unit');
  return ids.flatMap(d => ['SL', 'L', 'A', 'IN.L'].map(t => refOf(d, t)));
}

/** The part of the board a goal is about, for the camera to rest on when it isn't met. Null means the whole job. */
export function goalRef(g: Goal, inst: Installation): string | null {
  switch (g.kind) {
    case 'truth-table': return Object.keys(g.rows[0]?.set ?? {})[0] ?? g.rows[0]?.working?.[0] ?? null;
    case 'works': case 'polarity': case 'earthed': case 'fuse-ok': return g.device;
    case 'switch-in-line': return g.switch;
    case 'sleeved': return g.coreEnd;
    case 'ring': return Object.entries(inst.landings).find(([e, t]) => !t && g.cables.includes(e.split(':')[0]))?.[0] ?? g.cables[0] ?? null;
    case 'cable-ok': return g.cable;
    case 'rating-ok': return `${g.device}.${g.way}`;
    case 'joined': return g.a;
    case 'isolated-first': return Object.values(inst.devices).find(d => d.spec.type === 'consumer-unit')?.spec.id ?? null;
    default: return null;
  }
}
/** What Mo calls it when pointing. */
export function called(spec: DeviceSpec): string {
  const load = spec.props?.load?.name.toLowerCase();
  switch (spec.type) {
    case 'supply': return 'the meter'; case 'consumer-unit': return 'the board'; case 'battery': return 'the battery'; case 'plug-13a': return 'the plug';
    case 'ceiling-rose': case 'light': return 'the light'; case 'bulb-lv': return 'the bulb'; case 'resistor': return 'the resistor'; case 'connector': return 'the connector';
    case 'socket': return 'the socket'; case 'fcu': return 'the spur'; case 'cooker-switch': return 'the isolator'; case 'appliance': return load ? `the ${load}` : 'the appliance'; case 'met': return 'the earth bar'; case 'pipe': return 'the pipe';
    default: return 'the switch';
  }
}
