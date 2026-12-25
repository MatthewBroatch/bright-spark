/** One call-out as the player sees it: the list of suspects, what's been tested, who got the blame, and what Mo is showing. */
import { create } from 'zustand';
import type { CallOut, Cause, GoalResult, Installation, Instrument, Reading, TerminalRef, WiringLevel } from '../../shared/types';
import { SWITCH_TYPES } from '../../shared/devices';
import { board, setDirector, setWitness, stage, useBoard } from '../board/boardStore';
import { energised, goalDevices, litCount, setDevice, setWay, energiseSteps } from '../board/edit';
import { rig } from '../board/camera';
import { callouts, engine } from '../engine';
import { sound } from '../audio/sound';
import { hasUpgrade, reducedMotion } from '../state/game';
import { splitRef } from '../board/layout';
import { isolationNow } from '../job/isolationNow';
import { because, breakerOf, cap, causeOf, cured, handsIn, instead, inWords, isClue, isSleuthing, kindOf, list, nextMove, placeOf, proper, readingWords, sightWords, spotOf, strays, suspectsAt, together, wouldClear, works, type Aim, type Kind, type Move, type Scene, type Why } from './rules';

export interface Changed { id: string; /** what had already cleared it when it was changed */ why: Why | null; inst: Installation; left: string[] }
export interface Wrong { id: string; cost: number; why: string }
export type Verdict = { kind: 'wrong'; seen: string; parts: Wrong[] } | { kind: 'nearly'; text: string };
export interface CaseState {
  call: CallOut | null; guilty: string; level: WiringLevel | null;
  stage: 'ring' | 'work' | 'done';
  /** Crossed off the clipboard, by the player or by Mo. */ crossed: string[];
  /** What the player's own tests and eyes have cleared, whether or not they've noticed. Never shown until Mo's asked. */ cleared: Record<string, Why>;
  /** Changed since the power last went on. */ fresh: Changed[]; /** Everything changed so far. */ mended: string[];
  waste: number; tests: number; notes: string[];
  /** The suspect being looked at, ringed on the board. */ focus: string | null;
  /** "That's it!": who's being blamed. More than one lives there? Then ask which. */ blame: { ids: string[]; pick: string | null; stage: 'ask' | 'doing' | 'done' } | null;
  /** Mo crossing names off, with reasons. */ talk: { off: Array<{ ids: string[]; why: string }>; back: string[]; left: number } | null;
  aim: Aim | null; verdict: Verdict | null; /** What's on the screen while the power goes back on. */ line: string | null; slam: 'right' | 'wrong' | null;
  result: { clean: boolean; late: boolean; neat: boolean } | null;
}
const blank: CaseState = { call: null, guilty: '', level: null, stage: 'ring', crossed: [], cleared: {}, fresh: [], mended: [], waste: 0, tests: 0, notes: [], focus: null, blame: null, talk: null, aim: null, verdict: null, line: null, slam: null, result: null };
export const useCase = create<CaseState>(() => blank);
const get = useCase.getState, set = useCase.setState, B = useBoard.getState, putB = useBoard.setState;
/** Where to ring it. The spur's fuse and its switch are both on its face, so be exact about which. */
function whereabouts(c: Cause) {
  const i = B().inst, d = i.devices[c.at]?.spec; if (d?.type === 'fcu') return { x: d.x + (c.state ? 58 : -48), y: d.y + 44 };
  const p = rig.now?.find(spotOf(c)); return p ? { ...p, ...(i.cables[c.at] ? { cable: c.at } : {}) } : null;
}
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

let found: Record<string, TerminalRef | null> = {}, counted = new Set<string>(), unwatch: (() => void) | null = null, visit = 0;
/** Neither ruled out by anything seen or tested, nor already changed. */
export const openTo = (s: Pick<CaseState, 'call' | 'cleared' | 'mended'>) => s.call!.causes.map(c => c.id).filter(id => !s.cleared[id] && !s.mended.includes(id));
const scene = (): Scene => { const b = B(); return { call: get().call!, level: b.level, inst: b.inst, found, report: reportNow(), instrument: b.instrument, probes: b.probes }; };
const reportNow = () => { const { level, log } = B(); return isolationNow(level, log).report; };

function clear(ids: string[], why: Why, test?: { i: Instrument; a: TerminalRef; b: TerminalRef }): string[] {
  const s = get(), news = ids.filter(id => !s.cleared[id] && !s.mended.includes(id)); if (!news.length) return [];
  set({ cleared: { ...s.cleared, ...Object.fromEntries(news.map(id => [id, { ...why, instead: instead(s.call!, B().inst, s.guilty, id, test) }])) } }); return news;
}
const hunting = () => get().stage === 'work' && !!get().call && !get().fresh.length && !get().result;

/** Everybody the last thing cleared goes off the list, and Mo says so. */
function moCrosses(ids: string[], saw: string) {
  const s = get(), left = openTo(get()).length, names = list(ids.map(id => inWords(causeOf(s.call!, id))));
  set({ crossed: [...new Set([...s.crossed, ...ids])], aim: null });
  putB({ guide: null, said: { text: ids.length ? `${saw} That clears ${names}.${left === 1 ? ' And that leaves one.' : ''}` : `${saw} That could still be any of them. Ask me again and we’ll try something else.`, mood: ids.length ? 'proud' : 'thinking' } }); if (ids.length) sound.tickGood();
}

const witness = {
  tested(inst: Installation, i: Instrument, a: TerminalRef, b: TerminalRef, r: Reading, placed: boolean) {
    const s = get(), call = s.call; if (!call || s.stage !== 'work' || r.value === null && r.display === '---' && !r.lamps) return;
    const says = readingWords(inst, i, a, b, r.display), key = [i, ...[a, b].sort(), JSON.stringify(inst.landings), ...Object.entries(inst.devices).map(([d, x]) => `${d}${x.state.on}`)].join('|');
    if (placed && isSleuthing(call, inst, i) && !counted.has(key)) { counted.add(key); set({ tests: s.tests + 1, notes: [says, ...s.notes.filter(n => n !== says)].slice(0, 6) }); }
    if (!hunting()) return; const asked = s.aim?.kind === 'test' && isClue(s.aim.clue, i, a, b) && !!B().guide && ready(s.aim);
    const news = clear(callouts.clearedByTest(call, inst, i, a, b), { how: 'test', says }, { i, a, b });
    if (asked) { set({ aim: null }); moCrosses(news, says); }
  },
  looked() {
    const s = get(), call = s.call, b = B(); if (!call || !hunting() || !b.sol) return;
    const says = sightWords(b.inst, b.sol), news = clear(callouts.clearedByLooking(call, b.inst), { how: 'look', says });
    // Mo was on the way to a test, and just getting there has told them something.
    if (news.length && s.aim?.kind === 'test') moCrosses(news, says);
  },
  blame(id: string) {
    const s = get(); if (!s.call) return; const who = suspectsAt(s.call, id, new Set(s.mended)).map(c => c.id);
    if (!who.length) { sound.tickBad(); board.toast(suspectsAt(s.call, id).length ? 'You’ve already changed that.' : 'That’s not on the list of suspects.'); return; }
    sound.pick(); set({ blame: { ids: who, pick: who.length === 1 ? who[0] : null, stage: 'ask' }, focus: null }); putB({ mark: null });
  },
  enough() { set({ aim: null }); },
};
/** Is everything set the way this test wants it, with only the probes to go? */
const ready = (aim: Aim) => { const m = nextMove({ ...scene(), probes: { a: null, b: null } }, aim); return !!m && typeof m.until === 'object' && 'action' in m.until && m.until.action === 'measure'; };

// ───────── hints

const POWER: Move = { text: 'You’ve changed something, so there’s only one way to find out. Press “Switch it on”.', until: { action: 'power-on' }, tool: 'power' };
/** Keeps Mo one step ahead of whatever the player has just done. */
function guide() {
  const s = get(), b = B(); if (!s.aim || !s.call || b.phase === 'sequence' || s.blame || s.talk) return;
  let move: Move | null = s.fresh.length && !strays(s.call, b.inst, found).length ? POWER : nextMove(scene(), s.aim);
  if (!move) { set({ aim: null }); if (s.aim.kind === 'tidy') { aimNext(); return; } }
  if (move && b.guide && move.text === b.guide.text && move.point === b.guide.point) return;
  putB({ guide: move, ...(move && b.said ? { said: null } : {}) });
}
function aimNext() {
  const s = get(), call = s.call!, inst = B().inst, left = openTo(s), loose = strays(call, inst, found).length > 0;
  let aim: Aim;
  if (s.fresh.length || left.length <= 1) aim = loose || !left.length || s.fresh.length ? { kind: 'tidy' } : { kind: 'mend', cause: left[0] };
  else {
    const clue = callouts.nextTest(call, inst, left);
    if (clue) aim = { kind: 'test', clue };
    else if (loose) aim = { kind: 'tidy' };
    else {
      // Nothing to learn from here as things stand, so start from how they were found.
      const start = engine.solve(engine.createInstallation(s.level!)).settled, again = callouts.nextTest(call, start, left);
      const as = Object.fromEntries(Object.entries(start.devices).filter(([, d]) => SWITCH_TYPES.includes(d.spec.type)).map(([id, d]) => [id, d.state.on]));
      aim = again ? { kind: 'test', clue: { ...again, set: { ...as, ...again.set } } } : { kind: 'mend', cause: left[0] };
    }
  }
  set({ aim }); if (aim.kind === 'tidy' && !loose && !s.fresh.length) { set({ aim: null }); return; } guide();
}

export const casework = {
  begin(call: CallOut, guilty: string) {
    visit++; const level = callouts.level(call, guilty); found = {}; counted = new Set();
    setWitness(witness); setDirector(switchOn); set({ ...blank, call, guilty, level }, true); board.load(level);
    found = { ...B().inst.landings }; unwatch?.();
    let was = B(); unwatch = useBoard.subscribe(b => { const turned = b.inst !== was.inst || b.log !== was.log || b.instrument !== was.instrument || b.probes !== was.probes || b.phase !== was.phase; was = b; if (turned) queueMicrotask(guide); });
    return level;
  },
  end() { visit++; unwatch?.(); unwatch = null; setWitness(null); setDirector(null); board.unload(); },
  toWork() { sound.handset(); set({ stage: 'work' }); witness.looked(); },
  /** Show where a suspect is. */
  look(id: string | null) {
    const s = get(); sound.tick(); set({ focus: id }); if (!s.call) return; if (id) board.pick(null);
    putB({ mark: id ? whereabouts(causeOf(s.call, id)) : null });
  },
  cross(id: string) { const s = get(), off = s.crossed.includes(id); if (off) sound.drop(); else sound.sleeve(); set({ crossed: off ? s.crossed.filter(x => x !== id) : [...s.crossed, id] }); },
  /** Blame one from the clipboard. */
  accuse(id: string) { sound.pick(); putB({ mark: null, tool: { t: 'hand' } }); board.instrument(null); set({ blame: { ids: [id], pick: id, stage: 'ask' }, focus: null }); },
  choose(id: string) { const b = get().blame; if (b) { sound.pick(); set({ blame: { ...b, pick: id } }); } },
  letGo() { sound.tick(); set({ blame: null }); guide(); },

  async mend() {
    const s = get(), call = s.call!, id = s.blame?.pick; if (!id || s.blame!.stage !== 'ask' || B().phase === 'sequence') return;
    const inst = B().inst, c = causeOf(call, id), way = breakerOf(c), hands = handsIn(call, inst, c), me = visit;
    // A breaker clips on to a bar that stays live until the main switch is off, whatever its own lever says.
    if (way && inst.devices[splitRef(way)[0]].state.on) { set({ blame: null }); sound.tickBad(); board.say({ text: 'Not with the main switch on. A breaker clips to a bar at the back, and that bar’s live whichever way its lever points. Main switch off first, then prove it dead.', mood: 'worried' }); return; }
    const hot = hands.find(r => engine.isLive(inst, r)); if (hot) { set({ blame: null }); stage.shock(hot); return; }
    const left = openTo(s), kind = kindOf(call, c); stage.log({ t: 'accuse', fault: id }); stage.slip();
    set({ blame: { ...s.blame!, stage: 'doing' } }); noises(kind); await wait(reducedMotion() ? 350 : 1900); if (me !== visit) return;
    if (c.landings) for (const e of Object.keys(c.landings)) found[e] = proper(call)[e];
    const now = get(); set({ blame: { ...now.blame!, stage: 'done' }, fresh: [...now.fresh, { id, why: now.cleared[id] ?? null, inst, left }], mended: [...now.mended, id], waste: now.waste + (id === s.guilty ? 0 : c.cost), ...(now.aim ? { aim: { kind: 'tidy' as const } } : {}) });
    stage.forgetUndo(); putB({ inst: callouts.mend(call, B().inst, id), mark: null }); sound.tickGood();
  },
  /** Card's job is done: back to the board, or straight to the switch. */
  mended(on: boolean) { sound.tick(); set({ blame: null }); if (on) void board.powerOn(true); else guide(); },

  hint() {
    const s = get(), b = B(); if (!s.call || b.phase === 'sequence') return; if (s.aim) { putB({ said: null }); guide(); return; }
    sound.tick(); putB({ hints: b.hints + 1, said: null }); set({ focus: null }); putB({ mark: null });
    const news = Object.keys(s.cleared).filter(id => !s.crossed.includes(id)), back = s.crossed.filter(id => !s.cleared[id] && !s.mended.includes(id));
    if ((news.length || back.length) && !s.fresh.length) { set({ crossed: [...s.crossed.filter(id => !back.includes(id)), ...news], talk: { off: together(s.call, s.cleared, news), back, left: openTo(s).length } }); return; }
    aimNext();
  },
  /** That's been read. `more`: and carry on to the next test. */
  heard(more: boolean) { sound.tick(); set({ talk: null }); if (more) casework.hint(); },
  /** Seen the bad news. */
  onward() { sound.tick(); set({ verdict: null, focus: null }); sound.loop('hum', false); },
};
function noises(kind: Kind) {
  if (reducedMotion()) { sound.nip(); return; }
  const at = (ms: number, f: () => void) => setTimeout(f, ms);
  if (kind === 'screw') { sound.nip(); at(520, sound.nip); at(1040, sound.nip); at(1500, sound.relay); }
  else if (kind === 'wires') { sound.drop(); at(450, sound.drop); at(950, sound.nip); at(1450, sound.nip); }
  else if (kind === 'cable') { sound.snip(); at(350, sound.sleeve); at(850, sound.sleeve); at(1200, sound.nip); at(1550, sound.nip); }
  else { sound.drop(); at(600, sound.drop); at(950, sound.clunk); at(1350, sound.nip); }
}

// ───────── the switch-on

/** Put the board like this, and act out whatever it does. */
async function put(inst: Installation): Promise<boolean> {
  const was = B().sol, sol = engine.solve(inst); putB({ inst });
  for (const e of sol.events) await stage.playEvent(e);
  if (litCount(sol.settled, sol, 0.3) > litCount(sol.settled, was, 0.3)) sound.lightOn();
  putB({ sol, inst: sol.settled });
  // Only something going off stops the show. Anything quieter would be telling.
  return !sol.events.some(e => e.kind !== 'case-live' && e.kind !== 'cable-overheat' && e.kind !== 'bang');
}
/** What counts as finished: it works, it's mended and it's safe. How they made it safe on the way is a star, not a stopper. */
const judge = (level: WiringLevel, rs: GoalResult[]) => { const kind = (id: string) => level.goals.find(g => g.id === id)!; const must = rs.filter(r => !kind(r.id).optional && kind(r.id).kind !== 'isolated-first'), iso = rs.find(r => kind(r.id).kind === 'isolated-first'); return { ok: must.every(r => r.pass), bad: must.find(r => !r.pass), mended: rs.find(r => kind(r.id).kind === 'mended')?.pass, late: !!iso && (!iso.pass || !!iso.late), neat: rs.filter(r => kind(r.id).optional).every(r => r.pass) }; };

async function switchOn() {
  const s = get(), level = s.level!, call = s.call!, me = stage.begin(), mine = visit, live = () => stage.live(me) && mine === visit, b = B();
  const verdict = judge(level, engine.checkGoals(level, energised(b.inst), b.log)), big = s.fresh.length > 0 || verdict.ok, steps = energiseSteps(b.inst);
  if (!big && !steps.length) { sound.tickBad(); board.toast('It’s all switched on already.'); return; }
  stage.log({ t: 'power-on' }); set({ focus: null, blame: null, talk: null }); putB({ mark: null, said: null, toast: null, guide: null, phase: 'sequence', powered: true, instrument: null, probes: { a: null, b: null }, reading: null, tool: { t: 'hand' }, guest: null });
  // Same pace with motion turned down: the captions still have to be read, and hurrying would only make the lights flicker.
  const beat = wait;
  let gone = false;
  const feed = async (gap: number) => { for (const st of energiseSteps(B().inst)) { if (gone || !live()) return; if (st.kind === 'main' || st.kind === 'supply') sound.bigSwitch(); else sound.clunk();
    const i = B().inst; if (!await put(st.kind === 'way' ? setWay(i, st.device, st.way!, { on: true, tripped: false, locked: false }) : setDevice(i, st.device, { on: true, boardRcdTripped: false }))) gone = true; await beat(gap); } };
  if (!big) { await feed(300); if (!live()) return; putB({ phase: 'live' }); witness.looked(); return; }

  // The reveal. Everything off at the wall, then one thing at a time.
  putB({ dim: true }); set({ line: s.fresh.length ? 'Moment of truth' : 'Here goes' });
  const goal = level.goals.find(g => g.kind === 'truth-table'), both = new Set(goal?.kind === 'truth-table' ? goal.rows.flatMap(r => Object.keys(r.set)) : []);
  const all = Object.entries(B().inst.devices).filter(([id, d]) => SWITCH_TYPES.includes(d.spec.type) && !both.has(id)), plugs = all.some(([, d]) => d.spec.props?.load);
  // Where there are things plugged in, they're the show. A switch that only feeds the next socket goes on with the power.
  const taps = all.filter(([id, d]) => !plugs || d.spec.props?.load || works(call, id)).map(([id]) => id).sort((a, b) => Number(!!works(call, a)) - Number(!!works(call, b)));
  putB({ inst: all.reduce((i, [id]) => setDevice(i, id, { on: !taps.includes(id) }), B().inst) }); sound.drum(); await beat(1000); if (!live()) return; sound.drum(); await beat(800); if (!live()) return;
  set({ line: 'Power’s on…' }); await feed(520); if (!live()) return;
  for (const id of taps) { if (gone) break; const d = B().inst.devices[id].spec; set({ line: `${cap(d.props?.load ? `the ${d.props.load.name.toLowerCase()}` : works(call, id) ? `the ${works(call, id)}` : placeOf(B().inst, id))}…` }); sound.drum(); await beat(720); if (!live()) return; sound.rocker(); if (!await put(setDevice(B().inst, id, { on: true }))) gone = true; await beat(620); if (!live()) return; }
  if (goal?.kind === 'truth-table' && !gone) for (const row of goal.rows) { set({ line: cap(list(Object.entries(row.set).map(([id, on]) => `${placeOf(B().inst, id).replace(/^the switch at the /, '')} ${on ? 'down' : 'up'}`))) }); sound.rocker(); if (!await put(Object.entries(row.set).reduce((i, [id, on]) => setDevice(i, id, { on }), B().inst))) gone = true; await beat(820); if (!live()) return; if (gone) break; }
  await beat(350); if (!live()) return; set({ line: null });

  if (verdict.ok) {
    putB({ dim: false }); set({ slam: 'right' }); sound.success(); const at = [...goalDevices(level)]; for (const d of at) if (B().sol?.devices[d]?.working) stage.addFx({ kind: 'cheer', at: stage.devAt(B().inst, d) }, 1800);
    const guest = stage.guest('works'); await beat(1300); if (!live()) return; if (guest) { putB({ guest }); await wait(Math.min(3600, 1100 + guest.text.length * 30)); if (!live()) return; putB({ guest: null }); }
    const { bangs, shocks, hints } = B(); set({ slam: null, stage: 'done', fresh: [], result: { late: verdict.late, neat: verdict.neat, clean: !verdict.late && !bangs && !shocks && hints <= (hasUpgrade('flask') ? 1 : 0) } }); putB({ phase: 'live' }); return;
  }
  set({ slam: 'wrong' }); sound.sad(); await beat(1500); if (!live()) return; putB({ dim: false, phase: 'live' });
  if (verdict.mended && cured(call, B().inst, s.guilty)) { set({ slam: null, fresh: [], verdict: { kind: 'nearly', text: verdict.bad?.hint ?? 'Something isn’t back where it was.' } }); if (verdict.bad?.at) board.point(verdict.bad.at); return; }
  const seen = goal && !gone ? 'It’s still not right at every setting of the switches.' : sightWords(B().inst, B().sol), parts = s.fresh.map(f => { const c = causeOf(call, f.id); return { id: f.id, cost: c.cost, why: f.why ? because(f.why, c, seen) : wouldClear(call, f.inst, f.id, f.left) ?? 'You couldn’t have known that yet. Test until there’s only one left.' }; });
  sound.skip(); const now = get();
  set({ slam: null, fresh: [], aim: null, verdict: { kind: 'wrong', seen, parts }, cleared: { ...now.cleared, ...Object.fromEntries(parts.map(p => [p.id, { how: 'mended', says: '' } as Why])) }, crossed: [...new Set([...now.crossed, ...parts.map(p => p.id)])] });
  witness.looked();
}
