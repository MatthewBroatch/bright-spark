import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { content } from '../../content';
import type { CallOut, Instrument } from '../../shared/types';
import { board, useBoard } from '../board/boardStore';
import { casework, useCase } from '../callouts/caseStore';
import { callPay, causeOf, circuitOf, handsIn, sightWords, suspectsAt, testsLine, TOOL, type Move } from '../callouts/rules';
import { callouts, engine } from '../engine';
import { hide, testJoint, type Hunt } from '../lab/hands';
import { caseKey, freshCalls, pickCall, sanitiseCalls, tally } from '../state/calls';
import { nextJob } from '../state/progress';
import { freshSave, sanitise } from '../state/save';

const { bench, cases } = content.callouts!, every = cases.flatMap(call => call.causes.map(c => [call.id, c.id, call] as const));
const B = useBoard.getState, C = useCase.getState;

describe('saving', () => {
  it('opens a save from before call-outs with everything else as it was', () => {
    const old = { ...freshSave(), money: 321, finaleSeen: true } as Record<string, unknown>; delete old.calls;
    const now = sanitise(old); expect(now.calls).toEqual(freshCalls()); expect({ ...now, calls: undefined }).toEqual({ ...sanitise({ ...old, calls: freshCalls() }), calls: undefined }); expect(now.money).toBe(321);
  });
  it('keeps what has been found, and throws out rubbish', () => {
    const found = { 'half-dead/blue': { stars: 3, times: 2 } }; expect(sanitiseCalls({ found, last: 'half-dead/blue', bench: { stars: 2, paid: 20 } })).toMatchObject({ found, last: 'half-dead/blue', bench: { stars: 2, paid: 20 } });
    for (const junk of [null, 7, 'x', [], { found: 4 }, { found: { a: null, b: { stars: 'many' } }, bench: 'yes', last: 9 }]) expect(() => tally(cases, sanitiseCalls(junk))).not.toThrow();
  });
  it('never moves the campaign: same stars, same next job', () => {
    const s = freshSave(), t = { ...s, calls: { bench: { stars: 3 as const, paid: 20 }, last: null, found: Object.fromEntries(every.map(([a, b]) => [caseKey(a, b), { stars: 3 as const, times: 1 }])) } };
    expect(t.levels).toEqual(s.levels); expect(nextJob(content, t)?.id).toBe(nextJob(content, s)?.id); expect(content.levels.some(l => l.id === bench.id || cases.some(c => c.id === l.id))).toBe(false);
  });
});

describe('who rings next', () => {
  it('never the same fault twice running, whatever the dice say', () => {
    let last: string | null = null; for (let i = 0; i < 600; i++) { const p = pickCall(cases, { found: {}, last })!, k = caseKey(p.call.id, p.guilty); expect(k).not.toBe(last); last = k; }
  });
  it('favours faults not found yet, but found ones can come back', () => {
    const missing = every.slice(0, 6).map(([a, b]) => caseKey(a, b)), found = Object.fromEntries(every.slice(6).map(([a, b]) => [caseKey(a, b), { stars: 2 as const, times: 1 }])); let fresh = 0;
    for (let i = 0; i < 1000; i++) { const p = pickCall(cases, { found, last: null })!; if (missing.includes(caseKey(p.call.id, p.guilty))) fresh++; }
    expect(fresh).toBeGreaterThan(500); expect(fresh).toBeLessThan(1000);
  });
  it('still rings when the casebook is full', () => { const found = Object.fromEntries(every.map(([a, b]) => [caseKey(a, b), { stars: 3 as const, times: 1 }])); expect(pickCall(cases, { found, last: caseKey(every[0][0], every[0][1]) })).not.toBeNull(); expect(tally(cases, { ...freshCalls(), found })).toEqual({ found: 30, of: 30 }); });
});

describe('played through the real board', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { casework.end(); vi.useRealTimers(); });
  const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms), settle = async () => { await tick(20); for (let i = 0; i < 60 && B().phase === 'sequence'; i++) await tick(1000); };
  const start = async (call: CallOut, guilty: string) => { casework.begin(call, guilty); casework.toWork(); await settle(); };
  const meter = (i: Instrument) => { if (B().instrument !== i) board.instrument(i); };
  const at = (point: string) => { const p = B().probes; if (p.a && p.b) board.probe('b', null); board.probe(p.a && !p.b ? 'b' : 'a', point); };
  /** Do exactly what Mo says, and nothing else. */
  const obey = async (g: Move) => {
    const u = g.until as Record<string, unknown>, way = () => g.point!.replace(/\.L$/, '').split('.') as [string, string];
    if (u.isolation === 'off' || u.action === 'way') board.operate(...way(), 'way'); else if (u.isolation === 'lock') board.lock(...way());
    else if (String(u.isolation).startsWith('prove')) { meter('voltage-indicator'); board.prove(); } else if (u.isolation) { meter('voltage-indicator'); at(g.point!); }
    else if (u.action === 'main') board.operate(g.point!.split('.')[0], undefined, 'main'); else if (u.switched) board.operate(u.switched as string);
    else if (u.action === 'power-on') void board.powerOn(true); else if (u.land) { const [e, t] = (u.land as Array<[string, string]>)[0]; board.land(e, t); } else if (u.action === 'touch') board.land(g.point!, null);
    else if (u.action === 'measure') { if (g.tool) meter((Object.keys(TOOL) as Instrument[]).find(i => TOOL[i] === g.tool)!); else at(g.point!); }
    else if (u.action === 'accuse') board.accuse(g.point!.split('.')[0]); await settle();
  };
  const finish = async (says: string[]) => {
    for (let n = 0; n < 160; n++) {
      const s = C(); if (s.stage === 'done') return true; if (s.verdict) { says.push('wrong'); return false; }
      if (s.talk) { for (const o of s.talk.off) expect(o.why).not.toMatch(/something else|differently/); says.push(...s.talk.off.map(o => o.why)); casework.heard(false); } else if (s.blame) { if (!s.blame.pick) casework.choose(s.aim?.kind === 'mend' ? s.aim.cause : s.blame.ids[0]); void casework.mend(); await tick(2500); expect(C().blame?.stage).toBe('done'); casework.mended(true); await settle(); }
      else if (B().guide) { says.push(B().guide!.text); await obey(B().guide!); } else { if (B().said) says.push(B().said!.text); casework.hint(); } await tick(20);
    }
    return false;
  };
  const words = (says: string[]) => { for (const t of says) { expect(t).not.toMatch(/undefined|null|NaN|\[object|—|\bcu\.|:\d:/); expect(t.length).toBeGreaterThan(4); } };

  it.each(every)('%s, %s: doing what the hints say always finds it, first time, without a bang', async (_, guilty, call) => {
    await start(call, guilty); const says: string[] = []; expect(await finish(says), says.slice(-6).join('\n')).toBe(true); words(says);
    expect(C().mended).toEqual([guilty]); expect(C().waste).toBe(0); expect(B().shocks).toBe(0); expect(C().result).toMatchObject({ late: false, neat: true });
  });
  it.each(every)('%s, %s: blaming the wrong one costs the part, explains itself, and the hunt goes on', async (_, guilty, call) => {
    const wrong = call.causes[(call.causes.findIndex(c => c.id === guilty) + 1) % call.causes.length]; await start(call, guilty); const [l, n, e] = circuitOf(call).test, cu = circuitOf(call).board;
    for (const w of circuitOf(call).ways) { const [d, id] = w.split('.'); if (B().inst.devices[d].state.ways[id].on || B().inst.devices[d].state.ways[id].tripped) board.operate(d, id, 'way'); await settle(); board.lock(d, id); }
    if (wrong.at.startsWith(`${cu}.`) || wrong.at === cu) board.operate(cu, undefined, 'main'); await settle();
    meter('voltage-indicator'); board.prove(); await settle(); for (const [a, b] of [[l, n], [l, e], [n, e]]) { board.probe('a', a); board.probe('b', b); await settle(); } board.prove(); await settle();
    casework.accuse(wrong.id); void casework.mend(); await tick(2500); expect(C().blame?.stage, B().said?.text).toBe('done'); casework.mended(true); await settle();
    const v = C().verdict; expect(v?.kind).toBe('wrong'); if (v?.kind !== 'wrong') return; expect(v.parts).toEqual([{ id: wrong.id, cost: wrong.cost, why: expect.any(String) }]); words([v.seen, v.parts[0].why]);
    expect(C().waste).toBe(wrong.cost); expect(C().crossed).toContain(wrong.id); casework.onward(); const says: string[] = []; expect(await finish(says), says.slice(-6).join('\n')).toBe(true); words(says); expect(C().waste).toBe(wrong.cost); expect(C().result?.neat).toBe(false);
  });

  const named = (id: string) => cases.find(c => c.id === id)!;
  it('blaming the right one sounds just like blaming a wrong one', async () => {
    const hear = async (guilty: string, blame: string) => { await start(named('half-dead'), guilty); board.accuse(causeOf(named('half-dead'), blame).at); const s = [C().blame, B().said, B().toast]; casework.end(); return s; };
    expect(await hear('brown', 'brown')).toEqual(await hear('blue', 'brown'));
  });
  it('a blown fuse or bulb stays blown, however often the power goes off and on', async () => {
    for (const [id, cause, dev] of [['half-dead', 'fuse', 'fcu'], ['cold-boiler', 'fuse', 'fcu'], ['one-room-dark', 'bulb', 'r2']]) { await start(named(id), cause); expect(B().inst.devices[dev].state.blown).toBe(true); for (let i = 0; i < 2; i++) { board.powerOff(); await settle(); void board.powerOn(true); await settle(); expect(B().inst.devices[dev].state.blown).toBe(true); } casework.end(); }
  });
  it('a bang inside a cable shows at the board, not at the nail', async () => {
    const call = named('kitchen-trips'); await start(call, 'nail'); const seen: Array<{ x: number; y: number }> = [], cu = B().inst.devices.cu.spec, off = useBoard.subscribe(s => { for (const f of s.fx) if ('at' in f && f.at) seen.push(f.at as { x: number; y: number }); });
    for (const id of ['s1', 's2']) { if (B().phase !== 'sequence') board.operate(id); await settle(); } off(); const nail = call.causes.find(c => c.id === 'nail')!, cable = B().inst.cables[nail.at].spec, xs = cable.ends.map(e => e.x);
    for (const p of seen) expect(p.x, 'a flash over the nailed cable').not.toBeCloseTo((xs[0] + xs[1]) / 2, -1); for (const p of seen) expect(Math.abs(p.x - cu.x)).toBeLessThan(400);
  });
  it.each(every)('%s, %s: nothing on the board says who did it before a single test', async (_, guilty, call) => {
    await start(call, guilty); const c = causeOf(call, guilty), quiet = [B().said?.text, B().toast, B().ask && JSON.stringify(B().ask), B().guide?.text].join(' '); expect(quiet).not.toContain(c.name); expect(B().guide).toBeNull(); expect(B().danger).toBeNull(); expect(B().mark).toBeNull(); expect(C().crossed).toEqual([]); expect(C().notes).toEqual([]);
    // The job sheet reads the same whoever it was.
    const sheet = (id: string) => { const l = callouts.level(call, id); return [l.title, l.learn, l.hints, l.coach, l.goals.map(g => [g.text, g.hint])]; }; for (const x of call.causes) expect(sheet(x.id)).toEqual(sheet(guilty));
  });
  it('mending with the power on bites, and mends nothing', async () => { const call = named('half-dead'); await start(call, 'brown'); casework.accuse('brown'); await casework.mend(); expect(B().shocks).toBe(1); expect(C().mended).toEqual([]); expect(C().blame).toBeNull(); });
  it('crossing off the guilty one by mistake can’t strand anybody: the next hint brings it back', async () => { const call = named('daft-light'); await start(call, 'top'); casework.cross('top'); casework.hint(); expect(C().talk?.back).toContain('top'); expect(C().crossed).not.toContain('top'); });
});

describe('the small print', () => {
  it('has hands on a real wire, and a circuit to prove dead, for every suspect', () => { for (const call of cases) { const inst = engine.createInstallation(callouts.level(call, call.causes[0].id)); expect(circuitOf(call).ways.length).toBeGreaterThan(0); for (const c of call.causes) { expect(suspectsAt(call, c.at.split('.')[0]).map(x => x.id)).toContain(c.id); if (!c.at.startsWith(circuitOf(call).board)) expect(handsIn(call, inst, c).length, `${call.id}/${c.id}`).toBeGreaterThan(0); } } });
  it('says what was on when a breaker tripped', () => { const call = cases.find(c => c.id === 'dead-shower')!, inst = engine.createInstallation(callouts.level(call, 'damp')), sol = engine.solve(inst); expect(sightWords(sol.settled, sol)).toBe('The Shower breaker tripped with the 45 A isolator on.'); const two = cases.find(c => c.id === 'one-room-dark')!, i2 = engine.createInstallation(callouts.level(two, 'blue')), s2 = engine.solve(i2); expect(sightWords(s2.settled, s2)).toBe('With the Blue Room switch down and the new metal switch down, the Blue Room light came on, the Other Blue Room light didn’t, and nothing tripped.'); });
  it('counts tests kindly', () => { expect(testsLine(4, 3)).toBe('You used four tests. Three would do it.'); expect(testsLine(1, 1)).toBe('You used one test. You can’t do it in fewer.'); expect(testsLine(0, 0)).toContain('Watching the board was enough.'); expect(callPay(20, 60)).toBe(0); });
  it('hides the break somewhere new, and halving always finds it inside par', () => {
    const step = bench.steps.find(s => s.kind === 'halve')!; if (step.kind !== 'halve') return;
    for (let i = 0; i < 200; i++) expect(hide(12, 5)).not.toBe(5);
    for (let gap = 1; gap < step.joints; gap++) { let h: Hunt = { lo: 0, hi: step.joints + 1, tests: 0, at: null }; while (h.hi - h.lo > 1) h = testJoint(h, gap, Math.floor((h.lo + h.hi) / 2)); expect([h.lo, h.hi]).toEqual([gap, gap + 1]); expect(h.tests).toBeLessThanOrEqual(step.par); }
  });
});
