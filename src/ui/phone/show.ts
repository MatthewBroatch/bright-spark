/** The two scenes a phone gets that a desktop doesn't: a look round before you start, and the switch-on as something to watch. */
import type { GoalResult, Installation, SimEvent, WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { sound } from '../audio/sound';
import { reducedMotion } from '../state/game';
import { board, dangerIn, stage, useBoard } from '../board/boardStore';
import { dangerBox } from '../board/Danger';
import { applyStep, energised, goalDevices, setDevice } from '../board/edit';
import { around, blend, fit, rig, type Inset } from '../board/camera';
import { splitRef, type Pt } from '../board/layout';
import { buildModel, restingPlaces, type View } from '../board/model';
import { moOnEvents, moOnResults } from '../board/moSays';
import { paintRuns } from '../board/RunLayer';
import { along, called, goalRef, planRun } from '../board/trace';

const get = useBoard.getState, set = useBoard.setState;
let skip = false;
/** Next frame, or soon anyway if the page is in the background. */
const frame = () => new Promise<number>(r => { const t0 = performance.now(); let done = false; const go = () => { if (!done) { done = true; r(Math.min(60, performance.now() - t0)); } }; requestAnimationFrame(go); setTimeout(go, 60); });
const ease = (f: number) => f * f * (3 - 2 * f);
const snd = (f: () => void) => { if (!skip) f(); };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** How much of the screen the banners and cards cover. */
export const BANNERS = 4;
const under = (rows: number): Inset => { const s = rig.now!.size(); return s.w > s.h ? { r: rows ? Math.min(360, s.w * 0.42) : 0 } : { t: 40, b: rows ? Math.min(s.h * 0.46, rows * 70 + 28) : 0 }; };
/** The card that says why is taller, and the spot has to stay clear of it. */
const card = (): Inset => { const s = rig.now!.size(); return s.w > s.h ? { r: Math.min(360, s.w * 0.42) } : { t: 30, b: Math.min(s.h * 0.6, 430) }; };
const close = (p: Pt, k: number, i: Inset = {}): View => { const s = rig.now!.size(), r = 190 / k; return { ...fit({ x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r }, s, i, k, 0), k }; };
const near = () => { const s = rig.now!.size(); return clamp(Math.min(s.w, s.h) / 370, 0.8, 1.25); };

export const show = {
  skip() { if (get().scene === 'tour' || get().scene === 'run') skip = true; },
  /** Leave without finishing, for example if the phone becomes a big window. */
  cancel() { const s = get(); if (!s.scene) return; stage.begin(); set({ scene: null, trace: null, caption: null, mark: null, danger: null, held: null }); if (s.phase === 'sequence') { set({ phase: 'wiring' }); board.powerOff(); } },

  /** Source, switch, load, then settle where the work is. */
  async tour(level: WiringLevel) {
    const me = stage.begin(); skip = false; const r = rig.now; if (!r || reducedMotion()) return;
    const inst = get().inst, ds = Object.values(inst.devices).map(d => d.spec), src = ds.find(d => d.type === 'supply') ?? ds.find(d => ['consumer-unit', 'battery', 'plug-13a'].includes(d.type));
    const sw = ds.filter(d => d.type.startsWith('switch') || d.type === 'pull-cord' || d.type === 'cooker-switch'), want = [...goalDevices(level)].filter(d => d !== src?.id && !sw.some(s => s.id === d) && inst.devices[d]), loads = want.length ? want : ds.filter(d => d.props?.load).map(d => d.id);
    const at = (ids: string[]) => ids.map(d => r.find(d, true)).filter((p): p is Pt => !!p), n = sw.length;
    const stops: Array<{ ps: Pt[]; text: string }> = [];
    if (src) stops.push({ ps: at([src.id]), text: `Power starts at ${called(src)}` });
    if (n) stops.push({ ps: at(sw.map(d => d.id)), text: n > 1 ? `These switches${loads.length ? ' work it' : ''}` : `It goes through ${called(sw[0])}` });
    if (loads.length) stops.push({ ps: at(loads), text: loads.length === 1 ? `And has to reach ${called(inst.devices[loads[0]].spec)}` : loads.length === 2 ? 'And has to reach both of these' : 'And has to reach all of these' });
    const view = (ps: Pt[]) => ps.length > 1 ? fit(around(ps, 170), r.size(), { t: 30, b: 60 }, 0.85) : close(ps[0], Math.min(0.85, near()), { b: 40 });
    set({ scene: 'tour' }); const end = r.home(); let v: View | null = null;
    for (const s of stops) {
      if (!s.ps.length) continue; set({ caption: s.text }); const to = view(s.ps);
      if (v) await glide(me, () => to, 480); else rig.now?.paint(to);
      v = to; if (!await hold(me, 620)) break;
    }
    if (stage.live(me)) { set({ caption: null }); await glide(me, () => end, 520); }
    if (stage.live(me)) { rig.now?.paint(end); rig.now?.commit(); set({ scene: null, caption: null }); }
  },

  /** Switch on, and watch. Says how it went. */
  async run(replay = false): Promise<'ok' | 'held' | 'cancelled'> {
    const s = get(), level = s.level, calm = reducedMotion(), me = stage.begin(), before = replay && s.before ? s.before : s.inst, gone = () => !stage.live(me) || !rig.now; skip = false;
    if (!replay) { stage.log({ t: 'power-on' }); stage.tryOut(); }
    set({ phase: 'sequence', scene: 'run', before, inst: before, sol: null, results: null, shown: 0, picked: null, wireSel: null, said: null, guest: null, peek: 0, dim: true, powered: true, instrument: null, flow: false, warm: new Set(), fx: [], trace: null, mark: null, danger: null, held: null, caption: null });
    if (!replay) stage.coach();
    const rest = restingPlaces(level), plan = planRun(level, before, i => buildModel(level, i, rest)), tr = plan.trace, circuit = [...tr.runs.flatMap(r => r.pts), ...tr.loads.map(l => rig.now?.find(l.device, true)).filter((p): p is Pt => !!p)], whole = (rows: number) => fit(circuit.length > 2 ? around(circuit, 92) : rig.now!.all(), rig.now!.size(), under(rows), 1.2, 6);
    await frame(); await frame(); if (gone()) return 'cancelled';

    // Up close on whatever starts it: clunk.
    if (calm) { rig.now!.paint(whole(0)); } else await glide(me, () => close(tr.source, near()), 520);
    if (gone()) return 'cancelled'; snd(sound.bigSwitch); if (!skip) sound.loop('hum', true);
    let now = before; const gap = clamp(600 / Math.max(1, plan.steps.length), 90, 300);
    for (const st of plan.steps) { now = applyStep(now, st); set({ inst: now }); if (plan.steps.length > 1) snd(sound.clunk); await hold(me, calm ? 40 : gap); if (gone()) return 'cancelled'; }
    if (!plan.steps.length) await hold(me, calm ? 40 : 300);
    now = plan.base; set({ inst: now, trace: tr }); await frame(); await frame(); if (gone()) return 'cancelled';

    // Follow it through the copper.
    const pts = new Map(tr.runs.map(r => [r.key, r.pts])), pos = (k: string, f: number) => along(pts.get(k)!, f), dark = new Set(tr.loads.map(l => l.device)), flips = tr.switches.filter(x => plan.on.devices[x.device].state.on !== now.devices[x.device].state.on), T = plan.halt.length ? clamp(500 + tr.peak * 0.7, 800, 2200) : clamp(700 + tr.peak * 0.8, 1500, 2700), pace = tr.peak / T;
    let d = 0, rate = pace, front: Pt[] = [tr.source];
    const lit = () => set({ sol: { ...plan.sol, devices: Object.fromEntries(Object.entries(plan.sol.devices).filter(([id]) => !dark.has(id))) } });
    const step = (dt: number) => {
      d = Math.min(tr.end + 1, d + rate * dt); paintRuns(tr, d, pos);
      while (flips.length && flips[0].t <= d) { const x = flips.shift()!; now = setDevice(now, x.device, { on: plan.on.devices[x.device].state.on }); set({ inst: now }); snd(sound.rocker); }
      let any = false; for (const l of tr.loads) if (l.t <= d && dark.has(l.device)) { dark.delete(l.device); any = true; }
      if (any) { lit(); snd(sound.lightOn); }
    };
    flips.sort((a, b) => a.t - b.t);
    if (!calm && !skip && tr.peak > 0) {
      await chase(me, dt => {
        rate = d >= tr.peak ? 0 : Math.min(pace, (tr.peak + 0.01 - d) / Math.max(1, dt)); step(dt);
        const ahead = d + pace * 90, on = tr.runs.filter(r => !r.home && r.t0 <= d && d < r.t1 && r.t0 < tr.peak).map(r => along(r.pts, (ahead - r.t0) / r.len)); if (on.length) front = on;
        if (d >= tr.peak) { const l = tr.loads.filter(x => x.t > tr.peak - 260).map(x => rig.now!.find(x.device, true)).filter((p): p is Pt => !!p); if (l.length) front = l; }
        return front.length > 1 ? fit(around(front, 150), rig.now!.size(), { t: 20 }, near()) : close(front[0], near());
      }, () => d >= tr.peak, plan.halt.length ? 80 : 350);
      if (gone()) return 'cancelled';
    }
    // The far end of the run, in case that was cut short.
    if (plan.halt.length) { d = tr.peak; rate = 0; step(0); return await bang(me, plan.halt, replay); }
    now = plan.on; set({ inst: now }); if (calm || skip) { d = tr.end + 1; step(0); } dark.clear(); set({ sol: plan.sol });

    const results = replay ? [] : engine.checkGoals(level, energised(before), get().log), opt = new Set(level.goals.filter(g => g.optional).map(g => g.id)), ok = replay || results.every(r => r.pass || opt.has(r.id));
    const dead = [...goalDevices(level)].some(x => !plan.sol.devices[x]?.working);
    // Only a job with nothing on at all can be said to have stopped somewhere: a dim bulb has power, just not enough of it.
    const glows = Object.values(plan.sol.devices).some(x => x.level > 0.03);
    if (!ok && dead && tr.stops.length && !glows) {
      const p = tr.stops[0], dev = p.ref ? plan.on.devices[splitRef(p.ref)[0]].spec : null;
      const text = p.loose ? 'Power gets this far, to a wire that isn’t connected, and stops.' : p.t === 0 && dev ? `Power gets to ${called(dev)} and never leaves it.` : dev ? `Power gets as far as ${called(dev)}, then has nowhere to go.` : 'Power stops here.';
      return await rests(me, results, p.at, text);
    }
    // Pull out as it blooms, with the current still on its way home.
    rate = pace * 2.2; const rows = Math.min(BANNERS, results.length); if (!calm) await glide(me, () => whole(rows), 800, step); else rig.now!.paint(whole(rows));
    if (gone()) return 'cancelled';
    if (plan.soft.length && !skip) for (const e of plan.soft.slice(0, 2)) { const p = stage.eventAt(now, e); if (!calm) await glide(me, () => close(p, near()), 520, step); if (gone()) return 'cancelled'; await stage.playEvent(e); if (gone()) return 'cancelled'; }
    if (plan.soft.length && !replay) stage.countBang(plan.soft);
    if (replay) { await hold(me, calm ? 1200 : 3000, step); rate = 9; step(9999); return settle(me); }

    set({ results }); if (ok) snd(sound.success);
    if (ok && !skip) for (const x of goalDevices(level)) if (plan.sol.devices[x]?.working) stage.addFx({ kind: 'cheer', at: stage.devAt(now, x) }, 1800);
    const beat = calm ? 160 : clamp(2100 / Math.max(1, results.length), 230, 620);
    for (let i = 1; i <= results.length; i++) { set({ shown: i }); if (!ok || i > 1) snd(results[i - 1].pass ? sound.tickGood : sound.tickBad); await hold(me, beat, step); if (gone()) return 'cancelled'; }
    d = tr.end + 1; step(0);
    if (ok) { await hold(me, calm ? 500 : 800, step); return settle(me); }
    const said = plan.soft.length ? moOnEvents(plan.soft, now)?.text : undefined, bad = results.find(r => !r.pass && !opt.has(r.id))!, ref = goalRef(level.goals.find(g => g.id === bad.id)!, plan.on), at = plan.soft.length ? stage.eventAt(now, plan.soft[0]) : (bad.at && rig.now!.find(bad.at)) || (ref ? rig.now!.find(ref) : null);
    return await rests(me, results, at, said ?? moOnResults(results, opt, false, { lit: glows, tries: get().tries, danger: !!dangerIn(level, energised(before), results) }).text);
  },

  /** Off, and straight back to the bit that needs another look. */
  async back() {
    // The ring stays on what needs another look, and the board glides back to a size to work at, with that in the open.
    board.powerOff(); set({ scene: null, trace: null, held: null, results: null, shown: 0 });
    await frame(); await frame(); await frame(); if (!get().scene) rig.now?.work();
  },
};

async function glide(me: number, to: () => View, ms: number, step?: (dt: number) => void) {
  const from = rig.now?.view(); if (!from) return; let t = 0;
  while (t < ms && !skip) { const dt = await frame(); if (!stage.live(me) || !rig.now) return; t += dt; step?.(dt); rig.now.paint(blend(from, to(), ease(Math.min(1, t / ms)))); }
  if (stage.live(me)) rig.now?.paint(to());
}
/** Stay put for a moment. False if it was skipped or called off. */
async function hold(me: number, ms: number, step?: (dt: number) => void) { let t = 0; while (t < ms && !skip) { const dt = await frame(); if (!stage.live(me)) return false; t += dt; step?.(dt); } return !skip; }
/** Keep a moving thing in shot, then linger on it. */
async function chase(me: number, next: (dt: number) => View, done: () => boolean, linger: number) {
  let after = 0; while (!skip && after < linger) {
    const dt = await frame(); if (!stage.live(me) || !rig.now) return; const to = next(dt), v = rig.now.view(), f = 1 - Math.exp(-dt / 190), g = 1 - Math.exp(-dt / 330);
    rig.now.paint({ k: v.k * (to.k / v.k) ** g, cx: v.cx + (to.cx - v.cx) * f, cy: v.cy + (to.cy - v.cy) * f }); if (done()) after += dt;
  }
}
function settle(me: number): 'ok' | 'cancelled' { if (!stage.live(me) || !rig.now) return 'cancelled'; rig.now.commit(); set({ scene: 'hold', phase: 'results', guest: null }); return 'ok'; }

/** What just went wrong, in plain words. The card is the lesson, so no riddles here. */
function why(events: SimEvent[], inst: Installation): string {
  const bang = events.find(e => e.kind === 'bang'), trip = events.find(e => e.kind === 'mcb-trip'), off = events.some(e => e.kind === 'main-fuse-blown') ? 'and it took the main fuse with it' : trip ? 'so the breaker cut it off' : events.some(e => e.kind === 'rcd-trip') ? 'so the RCD cut it off' : events.some(e => e.kind === 'fuse-blown') ? 'so the fuse blew' : '';
  if (bang?.kind === 'bang' && !(trip?.kind === 'mcb-trip' && trip.reason === 'overload')) {
    const dev = inst.devices[splitRef(bang.at)[0]]?.spec, where = bang.cable ? 'inside this cable' : dev ? `at ${called(dev)}` : 'here';
    return `Short circuit ${where}. Power found a way back with nothing to slow it down${off && `, ${off}`}.`;
  }
  return moOnEvents(events, inst)?.text ?? 'Off it went.';
}
/** The camera is already on it when it goes. */
async function bang(me: number, events: SimEvent[], replay: boolean): Promise<'held' | 'cancelled'> {
  const spot = stage.eventAt(get().inst, events[0]), calm = reducedMotion(), level = get().level;
  for (const e of events) {
    const p = stage.eventAt(get().inst, e), v = rig.now!.view();
    if (!calm && Math.hypot(p.x - v.cx, p.y - v.cy) > 60) await glide(me, () => close(p, near()), e === events[0] ? 200 : 360); else if (calm) rig.now!.paint(close(p, near()));
    if (!stage.live(me) || !rig.now) return 'cancelled'; if (!skip) await stage.playEvent(e); if (!stage.live(me) || !rig.now) return 'cancelled';
    if (e === events[0]) { sound.loop('hum', false); set({ trace: null }); }
  }
  const s = engine.solve(engine.solve(get().inst).settled); set({ inst: s.settled, sol: { ...s, events: [] } });
  const loud = !replay && stage.countBang(events), guest = stage.guest(loud ? 'bang' : 'trip');
  if (loud) set({ peek: get().peek + 1 });
  if (guest && !skip) set({ guest });
  if (!calm) await glide(me, () => close(spot, near(), card()), 420); await hold(me, guest ? 1900 : 700); if (!stage.live(me) || !rig.now) return 'cancelled';
  set({ guest: null, peek: 0 });
  return rests(me, engine.checkGoals(level, energised(get().before!), get().log), spot, why(events, get().inst), true);
}
/** Hold on the spot that matters, then say why. */
async function rests(me: number, results: GoalResult[], at: Pt | null, text: string, drama = false): Promise<'held' | 'cancelled'> {
  const { level } = get(), opt = new Set(level.goals.filter(g => g.optional).map(g => g.id)); let bad = results.find(r => !r.pass && !opt.has(r.id)); const need = results.filter(r => !opt.has(r.id)), done = need.filter(r => r.pass).length;
  // Something that would hurt somebody outranks everything else on the card, and Mo puts his tester on it.
  const danger = dangerIn(level, energised(get().before!), results), lit = Object.values(get().sol?.devices ?? {}).some(x => x.level > 0.03), grave = !!danger && !drama && (lit || danger.live || done >= need.length - 1);
  if (grave && danger) { at = danger.at; bad = need.find(r => !r.pass && level.goals.find(g => g.id === r.id)?.kind === 'safe') ?? bad; text = moOnResults(results, opt, false, { lit, danger: true }).text; }
  const goal = bad && level.goals.find(g => g.id === bad!.id);
  set({ mark: at }); const to = (): View => (grave && at ? fit(around([at, ...dangerBox(at, level.board.w)], 90), rig.now!.size(), card(), near() * 0.95) : at ? close(at, near() * 0.95, card()) : fit(rig.now!.all(), rig.now!.size(), card()));
  if (reducedMotion()) rig.now!.paint(to()); else await glide(me, to, 620); if (grave && stage.live(me)) { set({ danger }); snd(sound.beep); } await hold(me, drama ? 300 : grave ? 1500 : 900);
  if (!stage.live(me) || !rig.now) return 'cancelled'; rig.now.paint(to()); rig.now.commit(); snd(sound.tickBad); sound.loop('hum', false);
  set({ scene: 'hold', phase: 'results', results, shown: results.length, held: { title: drama ? 'That’s not it' : grave ? 'That’s dangerous' : done && done >= need.length - 1 ? 'Nearly' : 'Not yet', text, goal: goal?.text, hint: bad?.hint ?? goal?.hint, done, total: need.length, mood: drama ? 'shocked' : grave ? 'worried' : 'thinking' } });
  return 'held';
}
