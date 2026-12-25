/** Pure edits to an installation, and the small questions the board asks about it. */
import { terminalsOf, SWITCH_TYPES } from '../../shared/devices';
import type { Action, CoachUntil, DeviceSpec, DeviceState, GoalResult, IsolationReport, Installation, SimEvent, Solution, TerminalRef, WireSpec, WiringLevel } from '../../shared/types';
import { occupants, parseEnd, splitRef, type EndRef } from './layout';

export const isWireEnd = (e: EndRef) => e.includes('#');
export const parseWireEnd = (e: EndRef): [string, 0 | 1] => { const i = e.lastIndexOf('#'); return [e.slice(0, i), Number(e.slice(i + 1)) as 0 | 1]; };

export function setDevice(inst: Installation, id: string, p: Partial<DeviceState>): Installation {
  const d = inst.devices[id]; if (!d) return inst;
  return { ...inst, devices: { ...inst.devices, [id]: { ...d, state: { ...d.state, ...p } } } };
}
export function setWay(inst: Installation, id: string, way: string, p: Partial<DeviceState['ways'][string]>): Installation {
  const d = inst.devices[id]; if (!d) return inst;
  const was = d.state.ways[way] ?? { on: false };
  return setDevice(inst, id, { ways: { ...d.state.ways, [way]: { ...was, ...p } } });
}
export function endAt(inst: Installation, e: EndRef): TerminalRef | null {
  if (!isWireEnd(e)) return inst.landings[e] ?? null;
  const [w, i] = parseWireEnd(e), wire = inst.wires[w]; return wire ? (i ? wire.to : wire.from) : null;
}
export const otherEnd = (e: EndRef): EndRef => { if (isWireEnd(e)) { const [w, i] = parseWireEnd(e); return `${w}#${i ? 0 : 1}`; } const p = parseEnd(e); return `${p.cable}:${p.end ? 0 : 1}:${p.core}`; };
export function endLocked(inst: Installation, e: EndRef): boolean {
  if (isWireEnd(e)) return !!inst.wires[parseWireEnd(e)[0]]?.locked;
  const p = parseEnd(e); return !!inst.cables[p.cable]?.spec.ends[p.end].locked;
}
export const capacityOf = (inst: Installation, t: TerminalRef) => { const [d, id] = splitRef(t), dev = inst.devices[d]; return dev ? terminalsOf(dev.spec).find(x => x.id === id)?.capacity ?? 0 : 0; };
export const roomAt = (inst: Installation, t: TerminalRef, mover?: EndRef) => (occupants(inst).get(t) ?? []).filter(e => e !== mover).length < capacityOf(inst, t);

export function landEnd(inst: Installation, e: EndRef, t: TerminalRef | null): Installation {
  if (!isWireEnd(e)) return { ...inst, landings: { ...inst.landings, [e]: t } };
  const [id, i] = parseWireEnd(e), w = inst.wires[id]; if (!w) return inst;
  if (!t) { const wires = { ...inst.wires }; delete wires[id]; return { ...inst, wires }; }
  if (t === (i ? w.from : w.to)) return inst;
  return { ...inst, wires: { ...inst.wires, [id]: { ...w, [i ? 'to' : 'from']: t } } };
}
export function addWire(inst: Installation, w: Omit<WireSpec, 'id'>): Installation {
  let n = 1; while (inst.wires[`w${n}`]) n++;
  return { ...inst, wires: { ...inst.wires, [`w${n}`]: { ...w, id: `w${n}` } } };
}

/** Undo puts the wiring back, never the breakers: those are real events on the job. */
export function restoreWiring(now: Installation, then: Installation): Installation {
  const devices = { ...now.devices };
  for (const [id, d] of Object.entries(devices)) { const t = then.devices[id]; if (t) devices[id] = { ...d, state: { ...d.state, fuse: t.state.fuse, ratings: t.state.ratings } }; }
  return { ...now, devices, landings: then.landings, sleeves: then.sleeves, wires: then.wires, cables: then.cables };
}

export interface Step { device: string; way?: string; kind: 'supply' | 'main' | 'way' | 'switch' }
/** Where the electricity comes in. A plug counts: it is pushed into a sound socket somewhere else. */
export const isOrigin = (type: string) => type === 'supply' || type === 'consumer-unit' || type === 'plug-13a';
/** Order a careful spark brings a board up in: supply, main switch, then one way at a time. */
export function energiseSteps(inst: Installation): Step[] {
  const s: Step[] = [], ds = Object.entries(inst.devices);
  for (const [id, d] of ds) if ((d.spec.type === 'supply' || d.spec.type === 'plug-13a') && !d.state.on) s.push({ device: id, kind: 'supply' });
  for (const [id, d] of ds) if (d.spec.type === 'consumer-unit') {
    if (!d.state.on) s.push({ device: id, kind: 'main' });
    for (const w of d.spec.props?.ways ?? []) if (w.kind !== 'spare' && !d.state.ways[w.id]?.on) s.push({ device: id, way: w.id, kind: 'way' });
  }
  return s;
}
export const switchSteps = (inst: Installation): Step[] =>
  Object.entries(inst.devices).filter(([, d]) => SWITCH_TYPES.includes(d.spec.type) && !d.state.on).map(([device]) => ({ device, kind: 'switch' as const }));
export function applyStep(inst: Installation, s: Step): Installation {
  if (s.kind === 'way') return setWay(inst, s.device, s.way!, { on: true, tripped: false, locked: false });
  return setDevice(inst, s.device, { on: true, ...(s.kind !== 'switch' ? { boardRcdTripped: false } : {}) });
}
/** Everything fed, nothing locked, before any protection has had its say: what the goals are judged on. */
export function energised(inst: Installation): Installation { return energiseSteps(inst).reduce(applyStep, inst); }

/** Can be seen to be on. A powered board, an empty socket and a smart switch are live, not lit. */
const shines = ({ type, props }: DeviceSpec) => type === 'ceiling-rose' || type === 'light' || type === 'bulb-lv' || type === 'appliance' || (type === 'socket' && !!props?.load);
/** How many lamps and appliances are on, however feebly. */
export const litCount = (inst: Installation, sol: Solution | null | undefined, over = 0.03) => sol ? Object.values(inst.devices).filter(d => shines(d.spec) && (sol.devices[d.spec.id]?.level ?? 0) > over).length : 0;

export const isBang = (e: SimEvent) => e.kind === 'bang' || e.kind === 'main-fuse-blown' || e.kind === 'fuse-blown' || e.kind === 'bulb-blown' || (e.kind === 'mcb-trip' && e.reason === 'short-circuit');

type CoachStep = { point?: string; until: CoachUntil };
const leg = (t: string) => { const id = splitRef(t)[1], i = id.lastIndexOf('.'), last = id.slice(i + 1); return { part: id.slice(0, Math.max(0, i)), role: last === 'N' || last === 'E' ? last : 'L' }; };
/** Is `now` as good as the screw Mo named? The two sides of a switch or a bulb are; live, neutral and earth are not, nor is somebody else's breaker. */
export function rightScrew(now: string | null | undefined, want: string): boolean {
  if (!now) return false; if (now === want) return true; if (splitRef(now)[0] !== splitRef(want)[0]) return false;
  const a = leg(now), b = leg(want); return a.role === b.role && (a.role === 'E' || a.part === b.part);
}
/** What was done since the power last went on. Breakers switched off and locked before that are on again. */
const sinceOn = (log: Action[]) => log.slice(log.map(a => a.t).lastIndexOf('power-on') + 1);
export function coachMet({ until: u, point }: CoachStep, inst: Installation, log: Action[], switched: ReadonlySet<string>, goals: () => GoalResult[], isolation: () => IsolationReport): boolean {
  if (u === 'tap') return false;
  if ('landed' in u) { const on = inst.landings[u.landed]; return !!on && (!point?.includes('.') || rightScrew(on, point)); }
  if ('land' in u) return !nextToLand(u, inst);
  if ('atLeast' in u) return (inst.cables[u.atLeast[0]]?.csa ?? 0) >= u.atLeast[1];
  if ('wired' in u) { const [a, b] = u.wired, is = (t: string, want: string) => t === want || t.startsWith(`${want}.`); return Object.values(inst.wires).some(w => (is(w.from, a) && is(w.to, b)) || (is(w.from, b) && is(w.to, a))); }
  if ('action' in u) return (u.action === 'way' || u.action === 'lock' ? sinceOn(log) : log).some(a => a.t === u.action);
  if ('switched' in u) return switched.has(u.switched);
  if ('isolation' in u) return !!isolation().steps.find(s => s.id === u.isolation)?.done;
  return goals().some(g => g.id === u.goal && g.pass);
}

/** The first wire of the step that isn't on its screw yet. */
export const nextToLand = (u: { land: Array<[string, string]> }, inst: Installation) => u.land.find(([end, t]) => !rightScrew(inst.landings[end], t));
/** The screw a step wants this wire on, if it's one of the step's own. */
export const wantedScrew = (c: CoachStep | null | undefined, end: string): string | undefined => { const u = c?.until; return !u || u === 'tap' ? undefined : 'landed' in u ? (u.landed === end ? c!.point : undefined) : 'land' in u ? u.land.find(([e]) => e === end)?.[1] : undefined; };
/** Steps about breakers and testing, which switching back on undoes. */
export const isIsolating = (u: CoachUntil) => typeof u === 'object' && ('isolation' in u || ('action' in u && (u.action === 'way' || u.action === 'lock')));
/** Where Mo is pointing right now. */
export const coachPoint = (c: { point?: string; until: CoachUntil } | undefined, inst: Installation) => (c && typeof c.until === 'object' && 'land' in c.until ? nextToLand(c.until, inst)?.[1] : undefined) ?? c?.point;
/** Steps about joining things up: these can be done another way round and still be right. */
/** The tool a step needs in your hand, so a phone can slide it into view. */
export function toolFor(u: CoachUntil | undefined): 'Hand' | 'Padlock' | 'Voltage' | null {
  if (!u || u === 'tap') return null; if (isJoining(u)) return 'Hand';
  const what = 'isolation' in u ? u.isolation : 'action' in u ? u.action : null; return what === 'lock' ? 'Padlock' : what === 'prove' || what === 'prove-before' || what === 'prove-after' || (what ?? '').startsWith('dead-') ? 'Voltage' : null;
}
export const isJoining = (u: CoachUntil) => typeof u === 'object' && ('landed' in u || 'land' in u || 'wired' in u);

/** The steps from here to the reference answer, so Mo can do it one wire at a time. */
export function answerSteps(from: Installation, to: Installation): Array<(i: Installation) => Installation> {
  const out: Array<(i: Installation) => Installation> = [];
  for (const [id, c] of Object.entries(to.cables)) if (from.cables[id]?.csa !== c.csa) out.push(i => ({ ...i, cables: { ...i.cables, [id]: c } }));
  for (const id of Object.keys(from.wires)) if (!to.wires[id]) out.push(i => { const wires = { ...i.wires }; delete wires[id]; return { ...i, wires }; });
  for (const [e, t] of Object.entries(from.landings)) if (t && to.landings[e] !== t) out.push(i => ({ ...i, landings: { ...i.landings, [e]: null } }));
  for (const [e, t] of Object.entries(to.landings)) if (t && from.landings[e] !== t) out.push(i => ({ ...i, landings: { ...i.landings, [e]: t }, sleeves: to.sleeves[e] ? { ...i.sleeves, [e]: to.sleeves[e] } : i.sleeves }));
  for (const [id, w] of Object.entries(to.wires)) if (!from.wires[id]) out.push(i => ({ ...i, wires: { ...i.wires, [id]: w } }));
  out.push(() => to);
  return out;
}

export const goalDevices = (level: WiringLevel) => new Set(level.goals.flatMap(g => g.kind === 'truth-table' ? g.rows.flatMap(r => [...(r.working ?? []), ...(r.dead ?? [])]) : g.kind === 'works' || g.kind === 'polarity' ? [g.device] : []));
