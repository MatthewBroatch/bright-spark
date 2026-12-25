import { create } from 'zustand';
import { engine } from '../engine';
import { SWITCH_TYPES } from '../../shared/devices';
import type { Action, Csa, Line, GoalResult, Installation, Instrument, Reading, SimEvent, Solution, TerminalRef, WireColour, WiringLevel } from '../../shared/types';
import { sound } from '../audio/sound';
import { reducedMotion, useGame } from '../state/game';
import { addWire, answerSteps, applyStep, coachMet, endAt, isIsolating, isJoining, rightScrew, wantedScrew, endLocked, energised, energiseSteps, goalDevices, isBang, isOrigin, isWireEnd, landEnd, litCount, otherEnd, parseWireEnd, restoreWiring, roomAt, setDevice, setWay, switchSteps } from './edit';
import { MO_DEAD, MO_POINT, MO_RELIVE, moOnCall, moOnEvents, moOnResults, moOnScrew, moOnShock, moOnSlip, type Said } from './moSays';
import { isolationNow } from '../job/isolationNow';
import { wantsIsolation, whyNot } from '../job/isolationTalk';
import type { Trace } from './trace';
import { screwName } from './termWords';
import type { Tip } from './clear';
import { WIRE } from './bits';
import { nearestT } from './pick';
import { curvePath, parseEnd, sheathPoints, splitCurve, splitRef, terminalPos, wireCurve, type EndRef, type Pt } from './layout';

export type Tool = { t: 'hand' } | { t: 'snips' } | { t: 'reel'; i: number } | { t: 'sleeve'; colour: WireColour } | { t: 'lock' } | { t: 'accuse' };
export type Picked = { kind: 'end'; ref: EndRef } | { kind: 'term'; ref: TerminalRef } | null;
export interface Fx { id: number; kind: 'bang' | 'trip' | 'pop' | 'smoke' | 'arc' | 'spark' | 'shock' | 'cheer' | 'snip'; at: Pt; cable?: string; device?: string; /** the two halves of a cut wire, each drawn from its own terminal */ halves?: Array<{ from: Pt; d: string; colour: WireColour; csa: number }> }
export type Phase = 'wiring' | 'sequence' | 'results' | 'live';

export interface BoardState {
  level: WiringLevel; sandbox: boolean;
  inst: Installation; before: Installation | null; sol: Solution | null;
  powered: boolean; phase: Phase; dim: boolean;
  log: Action[]; undo: Installation[]; redo: Installation[];
  tool: Tool; picked: Picked; wireSel: string | null;
  results: GoalResult[] | null; shown: number;
  /** The customer, popping in with one line. And how many neighbours have come to look. */
  guest: Line | null; peek: number;
  said: Said | null; toast: { text: string; n: number } | null;
  bangs: number; shocks: number; hints: number; showedMe: boolean;
  /** Times it has been switched on. Once Mo has said a thing, `told` stops it being said twice. */
  tries: number; told: Set<string>;
  fx: Fx[]; jolt: number; flash: number; flow: boolean;
  instrument: Instrument | null; probes: { a: TerminalRef | null; b: TerminalRef | null }; reading: Reading | null; /** the tester is on its proving unit right now */ proved: boolean;
  /** Why the last dark reading didn't count, for the tester's own screen. */ note: string | null;
  coach: number; /** Tips up to this one have been waved away. Mo speaks up again at the next. */ quiet: number; /** Asking first: switching on now would undo the making safe. */ ask: boolean;
  switched: Set<string>; animating: boolean; warm: Set<string>;
  /** Call-outs: what Mo is walking the player through, one move at a time. `tool` is the button it needs. */ guide: (Tip & { tool?: string }) | null;
  /** Phones only: a scene the camera is running, and what it needs on the board. */
  scene: 'tour' | 'run' | 'hold' | null; trace: Trace | null; caption: string | null; mark: (Pt & { /** ring a whole cable, not just a spot */ cable?: string }) | null; /** What the inspection found, with Mo's tester on it. */ danger: Danger | null; held: Held | null;
}
export interface Danger { at: Pt; reads: string; live: boolean }
/** Why the power run ended early, in Mo's words. */
export interface Held { title: string; text: string; goal?: string; hint?: string; done: number; total: number; mood: Said['mood'] }
const nullLevel = { id: '', kind: 'wiring', chapter: '', title: '', address: '', learn: '', intro: [], debrief: '', unlocks: [], pay: 0, board: { w: 1200, h: 760, scene: 'bench' }, devices: [], cables: [], goals: [], hints: [], solution: {} } as unknown as WiringLevel;
const empty: Installation = { devices: {}, cables: {}, landings: {}, sleeves: {}, wires: {}, faults: [] };

const init = (level: WiringLevel, sandbox: boolean, inst?: Installation): BoardState => ({
  level, sandbox, inst: inst ?? (level.id ? engine.createInstallation(level) : empty), before: null, sol: null, powered: false, phase: 'wiring', dim: false,
  log: [], undo: [], redo: [], tool: level.wirePalette?.length && !level.cables.length ? { t: 'reel', i: 0 } : { t: 'hand' }, picked: null, wireSel: null,
  results: null, shown: 0, guest: null, peek: 0, said: null, toast: null, bangs: 0, shocks: 0, hints: 0, showedMe: false, tries: 0, told: new Set(), fx: [], jolt: 0, flash: 0, flow: false,
  instrument: null, probes: { a: null, b: null }, reading: null, proved: false, note: null, coach: 0, quiet: -1, ask: false, switched: new Set(), animating: false, warm: new Set(), guide: null,
  scene: null, trace: null, caption: null, mark: null, danger: null, held: null,
});

export const useBoard = create<BoardState>(() => init(nullLevel, false));
const get = useBoard.getState, set = useBoard.setState;
let run = 0, fxId = 1, toastN = 1, proving = 0;
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

function addFx(f: Omit<Fx, 'id'>, ms = 1600) { const id = fxId++; set(s => ({ fx: [...s.fx, { ...f, id }] })); setTimeout(() => set(s => ({ fx: s.fx.filter(x => x.id !== id) })), ms); }
const devAt = (i: Installation, id: string): Pt => { const d = i.devices[id]?.spec; return d ? { x: d.x, y: d.y } : { x: 0, y: 0 }; };
const termAt = (i: Installation, r: TerminalRef): Pt => {
  if (r.includes(':')) { const on = i.landings[r], { cable, end } = parseEnd(r), e = i.cables[cable]?.spec.ends[end]; return on ? termAt(i, on) : e ? { x: e.x, y: e.y } : { x: 0, y: 0 }; }
  return terminalPos(i, r) ?? devAt(i, splitRef(r)[0]);
};
/** Half way along a cable's drawn route. */
function midCable(i: Installation, id: string): Pt | null {
  const w = i.wires[id]; if (w) { const a = terminalPos(i, w.from), b = terminalPos(i, w.to); return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 30 } : null; }
  const c = i.cables[id]?.spec; if (!c) return null;
  const pts = sheathPoints(c.ends, c.path), seg = pts.slice(1).map((p, k) => Math.hypot(p.x - pts[k].x, p.y - pts[k].y)); let half = seg.reduce((a, b) => a + b, 0) / 2;
  for (let k = 0; k < seg.length; k++) { if (half <= seg[k]) { const t = half / (seg[k] || 1); return { x: pts[k].x + (pts[k + 1].x - pts[k].x) * t, y: pts[k].y + (pts[k + 1].y - pts[k].y) * t }; } half -= seg[k]; }
  return pts[0];
}
function toast(text: string) { set({ toast: { text, n: toastN++ } }); }
const say = (s: Said | null) => { if (s) set({ said: s }); };
const logIt = (...a: Action[]) => set(s => ({ log: [...s.log, ...a] }));

let turn = Math.floor(Math.random() * 9);
export type Moment = 'bang' | 'trip' | 'works';
/** The worst thing in a list of events, as the customer would see it. */
export const momentOf = (events: SimEvent[]): Moment | null => events.some(isBang) ? 'bang' : events.some(e => e.kind === 'mcb-trip' || e.kind === 'rcd-trip' || e.kind === 'fuse-blown') ? 'trip' : null;
/** Whoever is on site says one thing, then leaves the floor to Mo. */
async function react(kind: Moment | null, me: number) {
  const s = get(), lines = kind && !s.sandbox ? s.level.reactions?.[kind] : undefined; if (!lines?.length) return;
  const guest = lines[turn++ % lines.length]; sound.tick(); set({ guest });
  await wait(Math.min(4200, 1300 + guest.text.length * 34));
  if (run === me) set({ guest: null });
}

/** On a call-out, whoever is keeping the notes. The board only says what happened, never what it means. */
export interface Witness {
  /** A meter was read. `placed`: the player put a probe down, as opposed to working a switch with both already on. */
  tested(inst: Installation, instrument: Instrument, a: TerminalRef, b: TerminalRef, reading: Reading, placed: boolean): void;
  /** Things settled: this is what anyone in the room can see. */ looked(): void;
  /** "That's it!", and this is what was tapped. */ blame(id: string): void;
  /** The player waved Mo's help away. */ enough(): void;
}
let witness: Witness | null = null;
export const setWitness = (w: Witness | null) => { witness = w; };
const onCall = () => !!get().level.callOut;
/** Every bang on a call-out shows at the board, where the noise is. Sparks in the wall would point at the nail. */
const boardAt = (i: Installation): Pt => { const cu = Object.values(i.devices).find(d => d.spec.type === 'consumer-unit'); return cu ? { x: cu.spec.x, y: cu.spec.y } : { x: 0, y: 0 }; };
/** Has the player put a wire somewhere it was neither found nor belongs? Then a bang is theirs. Otherwise the fault did it. */
const ownDoing = (l: WiringLevel, i: Installation) => l.callOut!.call.circuit.cables.some((c, k) => c.ends.some((end, e) => c.cores.some(({ id }) => { const now = i.landings[`${c.id}:${e}:${id}`]; return !!now && now !== (end.landed?.[id] ?? null) && now !== (l.cables[k]?.ends[e].landed?.[id] ?? null); })));

/** Acts out one thing that just happened. */
async function playEvent(e: SimEvent) {
    const i = get().inst, calm = reducedMotion();
    // Live metal and a hot cable are for the tester to find on a call-out, not for the scenery to give away.
    if (onCall() && (e.kind === 'case-live' || e.kind === 'cable-overheat')) return;
    switch (e.kind) {
      case 'bang': sound.bang(); addFx({ kind: 'bang', at: onCall() ? boardAt(i) : (e.cable && midCable(i, e.cable)) || termAt(i, e.at) }, 2600); set(s => ({ jolt: s.jolt + 1, flash: calm ? s.flash : s.flash + 1 })); await wait(520); break;
      case 'mcb-trip': sound.trip(); set({ inst: setWay(i, e.device, e.way, { on: false, tripped: true }) }); addFx({ kind: 'trip', at: termAt(i, `${e.device}.${e.way}.L`) }); await wait(480); break;
      case 'rcd-trip': sound.trip(); set({ inst: e.way ? setWay(i, e.device, e.way, { on: false, tripped: true }) : setDevice(i, e.device, { boardRcdTripped: true }) }); addFx({ kind: 'trip', at: e.way ? termAt(i, `${e.device}.${e.way}.L`) : devAt(i, e.device) }); await wait(480); break;
      case 'fuse-blown': sound.fuse(); set({ inst: setDevice(i, e.device, { blown: true }) }); addFx({ kind: 'pop', at: devAt(i, e.device) }); await wait(620); break;
      case 'main-fuse-blown': sound.bang(); set({ inst: setDevice(i, e.device, { blown: true }) }); addFx({ kind: 'bang', at: devAt(i, e.device) }, 2600); set(s => ({ jolt: s.jolt + 1 })); await wait(800); break;
      case 'cable-overheat': sound.sizzle(); set(s => ({ warm: new Set([...s.warm, e.cable]) })); { const m = midCable(i, e.cable); if (m) addFx({ kind: 'smoke', at: m, cable: e.cable }, 4000); } await wait(1100); break;
      case 'case-live': sound.crackle(); addFx({ kind: 'arc', at: devAt(i, e.device), device: e.device }, 2200); await wait(900); break;
      case 'bulb-blown': sound.fuse(); set({ inst: setDevice(i, e.device, { blown: true }) }); addFx({ kind: 'pop', at: devAt(i, e.device) }); await wait(620); break;
    }
}
const countBang = (events: SimEvent[]) => { const bang = events.some(isBang); if (bang) { set(s => ({ bangs: s.bangs + 1 })); useGame.getState().countBang(); } return bang; };
/** Acts out what just happened, in order. */
async function playEvents(events: SimEvent[], settled: Installation, me: number) {
  if (!events.length) { set({ inst: settled }); return; }
  for (const e of events) { if (run !== me) return; await playEvent(e); }
  if (run !== me) return;
  const mine = !onCall() || ownDoing(get().level, get().inst), bang = mine && countBang(events);
  set({ inst: settled });
  if (bang) { const n = get().peek + 1; set({ peek: n }); setTimeout(() => { if (get().peek === n) set({ peek: 0 }); }, 3800); }
  await react(momentOf(events), me); if (run !== me) return;
  say(onCall() ? moOnCall(events) : moOnEvents(events, settled));
}

/** Solve the live installation, act out any drama, show the result. */
async function resolve(me = run): Promise<void> {
  const was = get().sol, s = engine.solve(get().inst);
  if (litCount(s.settled, s, 0.3) > litCount(s.settled, was, 0.3)) sound.lightOn();
  // A dead short never gets as far as lighting anything, so show the drama before the settled picture.
  if (s.events.length) { await playEvents(s.events, s.settled, me); if (run !== me) return; }
  set({ sol: s, inst: s.settled });
  if (get().phase !== 'sequence') witness?.looked();
}

function edit(next: Installation, touched?: string, join = false) {
  const s = get();
  if (next === s.inst) return;
  set({ inst: next, undo: join ? s.undo : [...s.undo.slice(-60), s.inst], redo: [], mark: null, danger: null, results: null, ...(s.said && s.said === nag ? { said: null } : {}) });
  if (touched) { logIt({ t: 'touch', ref: touched }); slip(); }
  if (s.powered) void resolve();
  advanceCoach(s.inst);
}
/** Say one thing once. */
const tell = (key: string, what: Said) => { const s = get(); if (s.told.has(key)) return; set({ told: new Set([...s.told, key]), said: what }); };
/** Hands in before it was proved dead: Mo says so there and then, not at the end. */
function slip() {
  const { level, log, tries } = get(); if (!level.goals.some(g => g.kind === 'isolated-first')) return;
  const { report, again } = isolationNow(level, log); if (!report.complete) { sound.tickBad(); tell(`slip${tries}`, moOnSlip(again)); }
}
const isoDone = () => { const { level, log } = get(); return wantsIsolation(level) ? isolationNow(level, log).report.steps.filter(x => x.done).length : 0; };
let nag: Said | null = null;
/** Something was tested or proved. Tick it off out loud, or say why it didn't count. `was`: steps done before. */
function isolated(was: number) {
  const { level, inst, log, said } = get(); if (!wantsIsolation(level)) return;
  // With the power on, a dark tester on a call-out is a clue, not a mistake.
  if (level.callOut && !isolationNow(level, log).report.steps.find(x => x.id === 'off')?.done) return;
  const now = isoDone(), all = now === 7, why = now === was ? whyNot(level, inst, log) : null;
  if (why) { set({ note: why.short }); const before = get().said; tell(`why-${why.key}`, { text: why.mo, mood: 'thinking' }); if (get().said !== before) nag = get().said; return; }
  if (now <= was) return;
  if (said && said === nag) set({ said: null });
  if (!all) { sound.tickGood(); return; }
  // Mo's next line already says it's dead and what to do. If he has been told to pipe down, he says it anyway.
  sound.success(); set({ said: tipNow(get()) ? null : MO_DEAD });
}
const goalsFor = (inst: Installation) => engine.checkGoals(get().level, energised(inst), get().log);
const allPass = (level: WiringLevel, rs: GoalResult[]) => { const opt = new Set(level.goals.filter(g => g.optional).map(g => g.id)); return rs.every(r => r.pass || opt.has(r.id)); };
/** Moves Mo to the first thing still to do. `was`: the wiring before this change, so that what has just been undone can be told from what was never done. `next`: it was the Next button, not something done to the job. */
function advanceCoach(was?: Installation, next = false) {
  const s = get(), list = s.level.coach ?? []; if (!list.length) return; let i = s.coach, now: GoalResult[] | null = null, old: GoalResult[] | null = null;
  const goals = () => (now ??= goalsFor(s.inst)), iso = () => isolationNow(s.level, s.log).report, met = (c: typeof list[number]) => coachMet(c, s.inst, s.log, s.switched, goals, iso);
  // A wire came off, or was undone: back to the first step that was done and now isn't. Steps left for later are left alone.
  if (was && i > 0) {
    const before = () => (old ??= goalsFor(was)), wiring = (c: typeof list[number]) => typeof c.until === 'object' && !isIsolating(c.until) && !('action' in c.until) && !('switched' in c.until);
    const undone = list.findIndex((c, k) => k < i && wiring(c) && !met(c) && coachMet(c, was, s.log, s.switched, before, iso));
    // A job done some other good way skipped Mo's steps. Break it, and he picks up at the first one missing.
    const skipped = undone < 0 ? list.findIndex((c, k) => k < i && isJoining(c.until) && !met(c)) : -1;
    if (undone >= 0) i = undone; else if (skipped >= 0 && allPass(s.level, before()) && !allPass(s.level, goals())) i = skipped;
  }
  // A line that only waits for "Next" has nothing to tick it off in a live job, so getting on with the job does.
  if (!next && s.level.startsLive && i === s.coach && list[i]?.until === 'tap') i++;
  while (i < list.length && met(list[i])) i++;
  // Wired another way that works just as well? Then Mo has nothing left to say about it.
  if (i < list.length && isJoining(list[i].until) && allPass(s.level, goals())) { const last = list.length - 1; i = i <= last && JSON.stringify(list[last].until) === '{"action":"power-on"}' ? last : list.length; }
  // Hands in too early, or switched back on with work still to do, undoes the making safe: go back to the first step that needs doing again.
  const relit = !!s.level.startsLive && s.log.some(a => a.t === 'power-on');
  if (i < list.length || (relit && !allPass(s.level, goals()))) { const back = list.findIndex((c, k) => k < i && (relit ? isIsolating(c.until) : typeof c.until === 'object' && 'isolation' in c.until) && !met(c)); if (back >= 0) i = back; }
  if (i !== s.coach) set({ coach: i });
}
const breakerStep = (t: Tip) => typeof t.until === 'object' && (('action' in t.until && (t.until.action === 'way' || t.until.action === 'lock')) || ('isolation' in t.until && (t.until.isolation === 'off' || t.until.isolation === 'lock')));
/** What Mo is asking for right now, if he hasn't been waved away. */
export function tipNow(s: Pick<BoardState, 'level' | 'log' | 'coach' | 'quiet' | 'guide'>): Tip | null {
  if (s.guide) return s.guide;
  const step = s.coach > s.quiet ? s.level.coach?.[s.coach] : undefined; if (!step) return null;
  // Switched back on in the middle of a live job: making it safe comes before anything else he had to say.
  if (s.level.startsLive && !breakerStep(step)) {
    const { report, again } = isolationNow(s.level, s.log), done = (id: string) => report.steps.find(x => x.id === id)?.done;
    if (again && !done('off')) return { text: 'It’s all live again. Switch off at the board first.', until: { isolation: 'off' } };
    if (again && !done('lock')) return { text: 'Off. Now the padlock, so it stays off.', until: { isolation: 'lock' } };
  }
  return step;
}
/** On the right thing but the wrong screw: say so now, while the wire's still in mind. */
function screwed(e: EndRef) {
  const s = get(), want = wantedScrew(tipNow(s), e), on = endAt(s.inst, e); if (s.said || !want?.includes('.') || !on || rightScrew(on, want) || splitRef(on)[0] !== splitRef(want)[0]) return;
  nag = moOnScrew(screwName(s.inst, on), screwName(s.inst, want)); sound.tickBad(); set({ said: nag });
}
/** Padlocked, and part way through: worth asking before it all comes off. */
function halfway(): boolean {
  const s = get(); if (!s.level.startsLive || s.sandbox || !Object.values(s.inst.devices).some(d => Object.values(d.state.ways).some(w => w.locked))) return false;
  const step = s.level.coach?.slice(s.coach).find(c => c.until !== 'tap'); return !isolationNow(s.level, s.log).report.complete || (!!step && !(typeof step.until === 'object' && 'action' in step.until && step.until.action === 'power-on'));
}
/** How bad, for Mo's words: only call it working when it's the inspection alone that fails. */
export function howBad(level: WiringLevel, results: GoalResult[], danger: Danger | null, lit: boolean) {
  if (!danger) return null; const failed = level.goals.filter(g => !g.optional && g.kind !== 'safe' && !results.find(r => r.id === g.id)?.pass);
  return { live: danger.live, works: !failed.length, dark: !lit && failed.some(g => g.kind === 'works' || g.kind === 'truth-table') };
}
/** What Mo's tester says when it isn't a voltage. Short, to fit its screen. */
const READS: Record<string, string> = { 'live-metal': 'Live', 'live-end': 'Live', 'half-fed': 'Live', 'always-live': 'Still live', 'no-earth': 'No earth', swapped: 'Swapped' }, LIVE = ['live-metal', 'live-end', 'half-fed', 'always-live'];
/** The inspection's worst find, for Mo to put the tester on. */
export function dangerIn(level: WiringLevel, inst: Installation, results: GoalResult[]): Danger | null {
  const bad = results.find(r => !r.pass && level.goals.find(g => g.id === r.id)?.kind === 'safe'), worst = bad && engine.inspect(level, inst)[0]; if (!worst) return null;
  const volts = worst.volts ? Math.round(worst.volts) : 0; return { at: termAt(inst, bad.at ?? worst.at), reads: volts > 12 ? `${volts} V` : READS[worst.kind] ?? 'Unsafe', live: volts > 12 || LIVE.includes(worst.kind) };
}

/** Is it safe, and allowed, to handle this? Says why not. */
function mayHandle(refs: Array<TerminalRef | null>): boolean {
  const s = get();
  if (s.phase === 'sequence' || s.animating) return false;
  if (s.powered && !s.level.startsLive) { toast('Power’s on. Switch off before you touch anything.'); sound.tickBad(); return false; }
  if (s.powered) {
    const hot = refs.find(r => r && engine.isLive(s.inst, r));
    if (hot) { shock(hot); return false; }
  }
  return true;
}
/** A cut wire springs back to its two terminals. */
function recoil(i: Installation, id: string, at?: Pt) {
  const w = i.wires[id], a = w && terminalPos(i, w.from), b = w && terminalPos(i, w.to); if (!a || !b) return;
  const c = wireCurve(a, a.a, b, b.a), t = Math.max(0.1, Math.min(0.9, at ? nearestT(c, at) : 0.5)), [l, r] = splitCurve(c, t), back = { a: r.d, b: r.c, c: r.b, d: r.a }, own = (k: typeof l, o: Pt) => curvePath({ a: { x: 0, y: 0 }, b: { x: k.b.x - o.x, y: k.b.y - o.y }, c: { x: k.c.x - o.x, y: k.c.y - o.y }, d: { x: k.d.x - o.x, y: k.d.y - o.y } });
  addFx({ kind: 'snip', at: l.d, halves: [{ from: l.a, d: own(l, l.a), colour: w.colour, csa: w.csa }, { from: back.a, d: own(back, back.a), colour: w.colour, csa: w.csa }] }, 520);
}
function shock(at: TerminalRef) {
  sound.shock(); logIt({ t: 'shock', at });
  addFx({ kind: 'shock', at: termAt(get().inst, at) }, 900);
  set(s => ({ shocks: s.shocks + 1, jolt: s.jolt + 1, said: moOnShock(), guest: null, picked: null }));
  useGame.getState().countShock();
}

/** Where an event happens, for a camera to be looking at. */
function eventAt(i: Installation, e: SimEvent): Pt {
  switch (e.kind) {
    case 'bang': return (e.cable && midCable(i, e.cable)) || termAt(i, e.at);
    case 'mcb-trip': return termAt(i, `${e.device}.${e.way}.L`);
    case 'rcd-trip': return e.way ? termAt(i, `${e.device}.${e.way}.L`) : devAt(i, e.device);
    case 'cable-overheat': return midCable(i, e.cable) ?? { x: 0, y: 0 };
    default: return devAt(i, e.device);
  }
}
/** What the phone's power run borrows: the same events, sparks and counting, with a camera on them. */
export const stage = {
  tryOut: () => set(s => ({ tries: s.tries + 1 })),
  shock, slip, forgetUndo: () => set({ undo: [], redo: [] }),
  begin: () => ++run, live: (me: number) => run === me, playEvent, countBang, eventAt, addFx, devAt, log: logIt, coach: () => advanceCoach(),
  guest: (kind: Moment | null): Line | null => { const l = kind ? get().level.reactions?.[kind] : undefined; return l?.length ? l[turn++ % l.length] : null; },
};
let director: (() => Promise<void>) | null = null;
/** On a phone the switch-on is a scene of its own, and this is who runs it. */
export const setDirector = (f: typeof director) => { director = f; };

/** A tip that only waits for "Next" has done its job once the player gets on and chooses. */
const pastTap = () => { const s = get(); if (s.level.coach?.[s.coach]?.until === 'tap') set({ coach: s.coach + 1 }); };

export const board = {
  load(level: WiringLevel, sandbox = false, inst?: Installation) {
    run++; sound.loop('hum', false);
    set(init(level, sandbox, inst), true);
    if (level.startsLive) { set({ powered: true, phase: 'live' }); set({ sol: engine.solve(get().inst) }); }
    // It had already gone wrong when the phone rang: whatever was going to trip or blow has.
    if (level.callOut) { const sol = engine.solve(get().sol!.settled); set({ inst: sol.settled, sol }); }
  },
  unload() { run++; sound.loop('hum', false); },
  toast, say: (s: Said) => set({ said: s }), hush: () => set({ said: null }),
  setTool(t: Tool) { sound.tick(); set({ tool: t, picked: null, wireSel: null }); },
  pick(p: Picked) { if (p) sound.pick(); set({ picked: p, wireSel: null }); },
  selectWire(id: string | null) { set({ wireSel: id, picked: null }); if (id) sound.tick(); },

  mayGrab(e: EndRef): boolean {
    const s = get();
    if (endLocked(s.inst, e)) { toast('That end is already made off. Leave it be.'); sound.tickBad(); return false; }
    return mayHandle([isWireEnd(e) ? null : e, endAt(s.inst, e), endAt(s.inst, otherEnd(e))]);
  },
  mayWire: (t: TerminalRef) => mayHandle([t]),
  /** Land, move or release an end. Returns false if it was refused. */
  land(e: EndRef, t: TerminalRef | null): boolean {
    const s = get();
    if (endAt(s.inst, e) === t) return true;
    if (t && !roomAt(s.inst, t, e)) { toast('No room. That terminal is full.'); sound.tickBad(); return false; }
    if (t && !mayHandle([t])) return false;
    const next = landEnd(s.inst, e, t);
    if (next === s.inst) { sound.drop(); return false; }
    if (t) { sound.nip(); addFx({ kind: 'spark', at: termAt(s.inst, t) }, 420); } else if (isWireEnd(e)) sound.snip(); else sound.drop();
    set({ picked: null }); edit(next, e); if (t) screwed(e); return true;
  },
  wire(a: TerminalRef, b: TerminalRef): boolean {
    const s = get(), t = s.tool, pal = s.level.wirePalette ?? [];
    if (a === b) return false;
    const p = pal[t.t === 'reel' ? t.i : 0]; if (!p) return false;
    if (p.max !== undefined && board.used(t.t === 'reel' ? t.i : 0) >= p.max) { toast('That reel is empty.'); sound.tickBad(); return false; }
    if (!roomAt(s.inst, a) || !roomAt(s.inst, b)) { toast('No room. That terminal is full.'); sound.tickBad(); return false; }
    if (!mayHandle([a, b])) return false;
    if (Object.values(s.inst.wires).some(w => (w.from === a && w.to === b) || (w.from === b && w.to === a))) { toast('Those two are already joined.'); return false; }
    sound.nip(); addFx({ kind: 'spark', at: termAt(s.inst, b) }, 420);
    set({ picked: null }); edit(addWire(s.inst, { from: a, to: b, colour: p.colour, csa: p.csa }), b); return true;
  },
  used(i: number) { const s = get(), p = s.level.wirePalette?.[i]; return p ? Object.values(s.inst.wires).filter(w => !w.locked && w.colour === p.colour && w.csa === p.csa).length : 0; },
  /**
   * Cut a wire out, or let a cable's core go from its terminal: the cable itself is never harmed.
   * `join` folds this cut into the last undo, so one swipe is one undo.
   */
  cut(id: string, at?: Pt, join = false): 'cut' | 'refused' | 'nothing' {
    const s = get(), wire = s.inst.wires[id], ref: EndRef = wire ? `${id}#0` : id, on = endAt(s.inst, ref); if (!on) return 'nothing';
    if (endLocked(s.inst, ref)) { sound.tickBad(); say({ text: 'Not that one. It’s made off and doing its job, so leave it be.', mood: 'worried' }); return 'refused'; }
    if (!mayHandle([wire ? null : ref, on, endAt(s.inst, otherEnd(ref))])) return 'refused';
    sound.snip(); if (wire) recoil(s.inst, id, at); else addFx({ kind: 'snip', at: at ?? termAt(s.inst, on) }, 520);
    set({ wireSel: null, picked: null }); edit(landEnd(get().inst, ref, null), ref, join); return 'cut';
  },
  snip(id: string) { board.cut(id); },
  sleeve(e: EndRef, colour: WireColour) {
    const s = get(); if (isWireEnd(e)) { toast('That wire is already the right colour all the way along.'); return; }
    if (endLocked(s.inst, e)) { toast('That end is already made off. Leave it be.'); return; }
    if (!mayHandle([endAt(s.inst, e), endAt(s.inst, otherEnd(e))])) return;
    const sleeves = { ...s.inst.sleeves }; if (sleeves[e] === colour) { delete sleeves[e]; toast('Sleeve off again. Tap once more to put it back.'); } else { sleeves[e] = colour; toast(`Sleeved ${WIRE[colour].name}.`); }
    sound.sleeve(); edit({ ...s.inst, sleeves }, e);
  },
  csa(cable: string, csa: Csa) { const s = get(), c = s.inst.cables[cable]; if (!c || !mayHandle([])) return; sound.snip(); pastTap(); edit({ ...s.inst, cables: { ...s.inst.cables, [cable]: { ...c, csa } } }); },
  rating(dev: string, way: string, a: number) { const s = get(); if (!mayHandle([])) return; sound.relay(); pastTap(); edit(setDevice(s.inst, dev, { ratings: { ...s.inst.devices[dev].state.ratings, [way]: a } })); },
  fuse(dev: string, a: number) { const s = get(); if (!mayHandle([])) return; sound.relay(); pastTap(); edit(setDevice(s.inst, dev, { fuse: a, blown: false })); },

  /** Work a switch, main switch, RCD or breaker. */
  operate(dev: string, way?: string, what: 'switch' | 'main' | 'way' | 'rcd' = 'switch') {
    const s = get(), d = s.inst.devices[dev]; if (!d || s.phase === 'sequence' || s.animating) return;
    const was = isoDone();
    if (what === 'way') {
      const w = d.state.ways[way!]; if (w?.locked) { toast('Your padlock is on it. That’s the point of it.'); sound.tickBad(); return; }
      const on = !w?.on && !w?.tripped; if (w?.tripped) toast('It had tripped. That’s it pushed fully off. Once more to switch it on.'); sound.clunk(); set({ inst: setWay(s.inst, dev, way!, { on, tripped: false }) }); logIt({ t: 'way', device: dev, way: way!, on });
    } else if (what === 'main') { sound.clunk(); set({ inst: setDevice(s.inst, dev, { on: !d.state.on }) }); logIt({ t: 'main', device: dev, on: !d.state.on }); }
    else if (what === 'rcd') { sound.clunk(); set({ inst: setDevice(s.inst, dev, { boardRcdTripped: !d.state.boardRcdTripped }) }); }
    else if (SWITCH_TYPES.includes(d.spec.type)) { const dozing = d.spec.type === 'switch-smart' && s.powered && !s.sol?.devices[dev]?.working; if (dozing) toast('Its little light is out. It can’t switch anything until it’s got power of its own.'); if (dozing) sound.tick(); else sound.rocker(); set({ inst: setDevice(s.inst, dev, { on: !d.state.on }) }); }
    else return;
    set(x => ({ switched: new Set([...x.switched, way ? `${dev}.${way}` : dev, dev]) }));
    if (s.powered) void resolve();
    // Probes already resting on something: that's a fresh reading now the breaker has moved.
    isolated(was); if (s.instrument) board.read(wantsIsolation(s.level));
    advanceCoach();
  },
  lock(dev: string, way: string) {
    const s = get(), w = s.inst.devices[dev]?.state.ways[way]; if (!w) return;
    if (w.on) { toast('Switch it off first, then lock it.'); sound.tickBad(); return; }
    const was = isoDone(); sound.relay(); set({ inst: setWay(s.inst, dev, way, { locked: !w.locked, tripped: false }) });
    if (w.tripped) logIt({ t: 'way', device: dev, way, on: false });
    if (!w.locked) { logIt({ t: 'lock', device: dev, way }); toast('Locked off and tagged. Key stays in your pocket.'); isolated(was); if (s.instrument) board.read(wantsIsolation(s.level)); }
    advanceCoach();
  },

  undo() { const s = get(); if (!s.undo.length || !mayHandle([])) return; const p = s.undo[s.undo.length - 1]; sound.drop(); set({ undo: s.undo.slice(0, -1), redo: [...s.redo, s.inst], inst: restoreWiring(s.inst, p), picked: null, wireSel: null, mark: null, danger: null, results: null, ...(s.said && s.said === nag ? { said: null } : {}) }); if (s.powered) void resolve(); advanceCoach(s.inst); },
  redo() { const s = get(); if (!s.redo.length || !mayHandle([])) return; const p = s.redo[s.redo.length - 1]; sound.nip(); set({ redo: s.redo.slice(0, -1), undo: [...s.undo, s.inst], inst: restoreWiring(s.inst, p), picked: null, wireSel: null, mark: null, danger: null, results: null }); if (s.powered) void resolve(); advanceCoach(s.inst); },
  /** Pull it all out and start again. Bangs and hints already taken still count. */
  reset() {
    const s = get(); if (s.phase === 'sequence' || s.level.callOut) return; run++; sound.loop('hum', false); sound.snip();
    const keep = { bangs: s.bangs, shocks: s.shocks, hints: s.hints, showedMe: false, tries: s.tries, told: s.told };
    set({ ...init(s.level, s.sandbox), ...keep, coach: 0 }, true);
    if (s.level.startsLive) { set({ powered: true, phase: 'live' }); set({ sol: engine.solve(get().inst) }); }
  },
  hint() { const s = get(); if (s.hints < s.level.hints.length) { set({ hints: s.hints + 1 }); sound.tick(); } },

  /** Pressing the big switch. `sure` skips the question. */
  async powerOn(sure = false) {
    if (get().phase === 'sequence' || get().animating) return;
    if (onCall()) { set({ ask: false, picked: null, wireSel: null }); return director?.(); }
    if (!sure && halfway()) { sound.tickBad(); set({ ask: true, said: null, picked: null }); return; }
    set({ ask: false }); const s = get();
    if (director && !s.sandbox) return director();
    const me = ++run, calm = reducedMotion();
    logIt({ t: 'power-on' }); stage.tryOut();
    set({ mark: null, danger: null, phase: 'sequence', before: get().inst, results: null, shown: 0, picked: null, wireSel: null, said: null, guest: null, peek: 0, dim: true, powered: true, instrument: null, warm: new Set() });
    advanceCoach();
    sound.bigSwitch(); await wait(calm ? 200 : 620); if (run !== me) return;
    sound.loop('hum', true);
    await resolve(me); if (run !== me) return;
    let gone = false;
    const feed = async (steps: ReturnType<typeof energiseSteps>, ms: number) => {
      for (const st of steps) {
        if (run !== me || gone) return;
        if (st.kind === 'switch') sound.rocker(); else sound.clunk();
        set({ inst: applyStep(get().inst, st) }); await wait(90); await resolve(me); if (run !== me) return;
        if (Object.values(get().inst.devices).some(d => d.spec.type === 'supply' && d.state.blown)) gone = true;
        await wait(ms);
      }
    };
    await feed(energiseSteps(get().inst), 330);
    const sw = switchSteps(get().inst); await feed(sw, 430);
    if (run !== me) return;
    // With two or three switches on one light, all "on" can mean off. Leave the light on if it can be.
    const want = goalDevices(s.level);
    if (!gone && sw.length && want.size && ![...want].some(d => get().sol?.devices[d]?.working)) {
      const last = sw[sw.length - 1].device, flip = setDevice(get().inst, last, { on: false });
      const alt = engine.solve(flip); if (!alt.events.length && [...want].some(d => alt.devices[d]?.working)) { sound.rocker(); set({ inst: flip }); await resolve(me); await wait(300); }
    }
    if (run !== me) return;
    if (s.sandbox) { set({ phase: 'live' }); return; }
    const results = engine.checkGoals(s.level, energised(get().before!), get().log);
    set({ results, phase: 'results' });
    for (let i = 1; i <= results.length; i++) { await wait(calm ? 90 : 360); if (run !== me) return; set({ shown: i }); if (results[i - 1].pass) sound.tickGood(); else sound.tickBad(); }
    const opt = new Set(s.level.goals.filter(g => g.optional).map(g => g.id)), ok = results.every(r => r.pass || opt.has(r.id));
    const c = get(), drama = !ok && c.said && c.bangs > s.bangs;
    const danger = ok ? null : dangerIn(s.level, energised(get().before!), results);
    if (!ok) { board.point(results.find(r => !r.pass && !opt.has(r.id))?.at); if (danger) { sound.beep(); set({ danger, mark: danger.at }); } }
    if (ok) {
      await wait(200); if (run !== me) return;
      sound.success();
      for (const d of goalDevices(s.level)) if (get().sol?.devices[d]?.working) addFx({ kind: 'cheer', at: devAt(get().inst, d) }, 1800);
      await react('works', me); if (run !== me) return;
    }
    if (!drama && !(c.said && !ok)) { const lit = litCount(c.inst, c.sol) > 0; say(moOnResults(results, opt, c.bangs + c.shocks + c.hints === 0 && !c.showedMe, { lit, bangs: c.bangs, tries: c.tries, danger: howBad(s.level, results, danger, lit) })); }
  },
  /** Ring the spot a goal is unhappy about. */
  point(ref?: string) { set({ mark: ref ? termAt(get().inst, ref) : null }); },
  /** Back to the wiring, with fresh fuses and the breakers where they were. What went wrong stays on the sheet until something is changed. */
  powerOff() {
    const s = get(); run++; sound.loop('hum', false); sound.clunk();
    if (s.level.startsLive) { let i = s.inst; for (const [id, d] of Object.entries(i.devices)) if (d.state.blown && !s.level.callOut) i = setDevice(i, id, { blown: false }); set({ inst: i, sol: engine.solve(i), phase: 'live', guest: null, peek: 0, dim: false, danger: null, said: s.phase === 'results' && s.results && !allPass(s.level, s.results) ? MO_RELIVE : null, toast: null, fx: [] }); advanceCoach(); return; }
    set({ powered: false, phase: 'wiring', guest: null, peek: 0, dim: false, inst: s.sandbox ? rest(s.inst) : s.before ?? s.inst, sol: null, said: null, toast: null, danger: null, flow: false, fx: [], warm: new Set() });
  },
  toggleFlow() { sound.tick(); set(s => ({ flow: !s.flow })); },
  coachNext() { sound.tick(); set(s => ({ coach: s.coach + 1 })); advanceCoach(undefined, true); },
  /** Wave this tip away. He'll be back for the next one, or when he's asked. */
  coachSkip() { sound.tick(); if (get().guide) { witness?.enough(); set({ guide: null }); return; } set(s => ({ quiet: s.coach })); },
  coachAsk() { sound.tick(); set(s => ({ quiet: Math.min(s.quiet, s.coach - 1) })); },
  /** Leave it locked, thanks. */ stay() { sound.tick(); set({ ask: false }); },

  async showMe() {
    const s = get(); if (s.phase === 'sequence' || s.animating || s.level.callOut) return;
    if (s.powered && !s.level.startsLive) board.powerOff();
    const me = ++run, from = get().inst, ans = engine.applySolution(s.level, from);
    set({ animating: true, showedMe: true, picked: null, instrument: null, said: { text: 'Budge up. Watch where each one goes, then have a go yourself.', mood: 'happy' } });
    for (const f of answerSteps(from, ans.inst)) { if (run !== me) return; set({ inst: f(get().inst) }); sound.nip(); await wait(reducedMotion() ? 60 : 260); }
    if (run !== me) return;
    set({ animating: false, log: ans.log.filter(a => a.t !== 'power-on'), undo: [...get().undo, from], coach: (s.level.coach ?? []).length });
    if (get().powered) void resolve();
  },

  instrument(i: Instrument | null) { sound.tick(); set({ instrument: i, probes: { a: null, b: null }, reading: null, note: null, proved: false, picked: null }); },
  probe(which: 'a' | 'b', t: TerminalRef | null) {
    const s = get(); if (s.proved) set({ proved: false }); if (s.probes[which] === t) return;
    if (t) sound.relay(); set({ probes: { ...s.probes, [which]: t }, reading: null, note: null }); board.read(true, true);
  },
  read(record = false, placed = false) {
    const s = get(), { a, b } = s.probes;
    const one = s.instrument === 'clamp' || s.instrument === 'socket-tester';
    if (!s.instrument || s.instrument === 'proving-unit' || !a || (!one && (!b || a === b))) return;
    const was = isoDone(), r = engine.measure(s.powered ? s.inst : deadCopy(s.inst), s.instrument, a, one ? a : b!);
    set({ reading: r, note: null }); if (record || r.value !== s.reading?.value) logIt({ t: 'measure', instrument: s.instrument, a, b: one ? a : b!, value: r.value });
    if (s.level.faults?.length && !s.level.callOut && !r.hazard && (s.instrument === 'continuity' || s.instrument === 'insulation')) tell('point', MO_POINT);
    if (r.hazard) { sound.bang(); addFx({ kind: 'pop', at: termAt(s.inst, a) }); set(x => ({ jolt: x.jolt + 1, bangs: x.bangs + 1, said: { text: r.hazard!, mood: 'shocked' } })); useGame.getState().countBang(); }
    else if (r.lamps?.some(Boolean)) sound.beep(); else sound.relay();
    advanceCoach(); isolated(was);
    if (!r.hazard) witness?.tested(s.inst, s.instrument, a, one ? a : b!, r, placed);
  },
  /** Both probes come off the job and into the proving unit, so nothing it says can be mistaken for the job. */
  prove() {
    const was = isoDone(), n = ++proving; sound.beep(); logIt({ t: 'prove' }); set({ proved: true, probes: { a: null, b: null }, reading: null, note: null });
    setTimeout(() => { if (n === proving) set({ proved: false }); }, 3400); advanceCoach(); isolated(was);
  },
  accuse(ref: string) {
    if (onCall()) { set({ tool: { t: 'hand' } }); witness?.blame(ref); return; }
    const s = get(), f = s.inst.faults.find(x => (x.kind === 'open-core' || x.kind === 'core-to-core') ? x.cable === ref : x.kind === 'device' ? x.device === ref : x.terminal === ref || splitRef(x.terminal)[0] === ref);
    logIt({ t: 'accuse', fault: f?.id ?? null }); set({ tool: { t: 'hand' } });
    if (f) { sound.success(); say({ text: 'That’s your problem. Well found, and you can prove it.', mood: 'proud' }); } else { sound.tickBad(); say({ text: 'Not that. Test it, don’t guess it. What do your readings say?', mood: 'thinking' }); }
    advanceCoach();
  },
  /** Swap the whole bench (the Shed adds and bins parts). Undo cannot cross that. */
  replace(inst: Installation, level?: WiringLevel) { set(s => ({ inst, level: level ?? s.level, undo: [], redo: [], picked: null, wireSel: null })); if (get().powered) void resolve(); },
  resolve: () => resolve(),
};
const unblow = (i: Installation) => Object.keys(i.devices).reduce((a, id) => setDevice(a, id, { blown: false, boardRcdTripped: false }), i);
/** Shed: fresh fuses, and the origin off so the next switch-on is a proper one. */
const rest = (i: Installation) => Object.entries(unblow(i).devices).reduce((a, [id, d]) => {
  if (!isOrigin(d.spec.type)) return a;
  return setDevice(a, id, { on: false, ways: Object.fromEntries(Object.entries(d.state.ways).map(([w, v]) => [w, { ...v, on: false, tripped: false }])) });
}, unblow(i));
/** Nothing fed: for testing a job that has not been switched on yet. */
function deadCopy(i: Installation): Installation {
  let o = i; for (const [id, d] of Object.entries(i.devices)) if (isOrigin(d.spec.type)) { o = setDevice(o, id, { on: false }); }
  return o;
}
export { parseWireEnd };
