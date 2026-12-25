import { describe, expect, it } from 'vitest';
import { content } from '.';
import { callouts, engine } from '../engine';
import { TERMINALS, terminalsOf } from '../shared/devices';
import { bookWords, words } from './words';
import { CARRIES, MAINS, benchRead, ampsFrom, ampsThrough, fuseHolds, rightFuse, ringAmps, sizeUp, staysDry, wattsFrom } from '../shared/lab';
import type { Action, CoachUntil, DeviceSpec, Installation, LabLevel, LabRange, LabStep, Level, WiringLevel } from '../shared/types';
import sizeSheet from '../ui/board/SIZES.md?raw';
import pinSheet from '../ui/codex/PINS.md?raw';
import spotSheet from '../ui/scenes/HOTSPOTS.md?raw';

const wiring = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');
const level = (id: string) => wiring.find(l => l.id === id)!;
const byId = wiring.map(l => [l.id, l] as const);
/** Call-outs as jobs, one for each suspect. They follow the same rules on room, manners and words. */
const calls = content.callouts!.cases.flatMap(c => c.causes.map(x => callouts.level(c, x.id))), extras: Level[] = [content.callouts!.bench, ...calls];
const callById = content.callouts!.cases.map(c => [c.id, callouts.level(c, c.causes[0].id)] as const);
const dupes = (ids: string[]) => ids.filter((x, i) => ids.indexOf(x) !== i);

// ── Playing a job ───────────────────────────────────────────

type Play = { inst: Installation; log: Action[] };
const solved = (l: WiringLevel): Play => engine.applySolution(l, engine.createInstallation(l));
const failed = (l: WiringLevel, p: Play) => engine.checkGoals(l, p.inst, p.log).filter(g => !g.pass);

describe('every wiring job', () => {
  it.each(byId)('%s: our answer passes every goal', (_, l) => expect(failed(l, solved(l)).map(g => g.id)).toEqual([]));
  it.each(byId)('%s: an untouched board is not a finished job', (_, l) => {
    const open = failed(l, { inst: engine.createInstallation(l), log: [] }).map(g => g.id);
    expect(open.filter(id => !l.goals.find(g => g.id === id)!.optional).length).toBeGreaterThan(0);
  });
  it.each(byId)('%s: our answer runs without drama', (_, l) => expect(engine.solve(solved(l).inst).events).toEqual([]));
  it.each(byId)('%s: is playable', (_, l) => {
    const inst = engine.createInstallation(l);
    for (const [end, t] of Object.entries(l.solution.landings ?? {})) {
      const [cable, n] = end.split(':'), c = l.cables.find(x => x.id === cable)!;
      expect(c.ends[Number(n) as 0 | 1].locked, `${end} is locked`).toBeFalsy();
      expect(t).not.toBe(inst.landings[end]);
    }
    for (const end of Object.keys(l.solution.sleeves ?? {})) expect(inst.landings, end).toHaveProperty(end);
    // No terminal is asked to take more than it holds.
    const used: Record<string, number> = {}, s = solved(l).inst;
    for (const t of [...Object.values(s.landings), ...Object.values(s.wires).flatMap(w => [w.from, w.to])]) if (t) used[t] = (used[t] ?? 0) + 1;
    for (const d of l.devices) for (const t of terminalsOf(d)) expect(used[`${d.id}.${t.id}`] ?? 0, `${d.id}.${t.id}`).toBeLessThanOrEqual(t.capacity);
  });
});

/** Take our answer, then get something wrong the way a real beginner would. */
const slip = (id: string, landings: Record<string, string | null>, more?: (p: Play) => void): Play => {
  const p = structuredClone(solved(level(id)));
  for (const k of Object.keys(landings)) expect(p.inst.landings, k).toHaveProperty(k);
  Object.assign(p.inst.landings, landings); more?.(p); return p;
};
const cutWire = (p: Play, from: string, to: string) => {
  const w = Object.values(p.inst.wires).find(x => x.from === from && x.to === to); expect(w).toBeTruthy(); delete p.inst.wires[w!.id];
};
const mistakes: Array<[job: string, slip: string, goal: string, () => Play]> = [
  ['first-light', 'bypasses the switch', 'switched', () => slip('first-light', {}, p => { cutWire(p, 'bat.+', 'sw.A'); p.inst.wires.x = { id: 'x', from: 'bat.+', to: 'bulb.A', colour: 'bench-red', csa: 0.75 }; })],
  ['first-light', 'forgets the way home', 'lit', () => slip('first-light', {}, p => cutWire(p, 'bulb.B', 'bat.-'))],
  ['two-bulbs', 'leaves them in a row', 'one', () => ({ inst: engine.createInstallation(level('two-bulbs')), log: [] })],
  ['two-bulbs', 'forgets the second way home', 'one', () => slip('two-bulbs', {}, p => cutWire(p, 'b1.B', 'bat.-'))],
  ['plug-top', 'swaps brown and blue', 'polarity', () => slip('plug-top', { 'flex:0:L': 'plug.N', 'flex:0:N': 'plug.L' })],
  ['plug-top', 'leaves the earth off', 'earth', () => slip('plug-top', { 'flex:0:E': null })],
  ['plug-top', 'leaves the 13 A fuse in', 'fuse', () => slip('plug-top', {}, p => { p.inst.devices.plug.state.fuse = 13; })],
  ['the-board', 'crosses the two neutrals', 'quiet', () => slip('the-board', { 'lights:0:N': 'cu.W2.N', 'power:0:N': 'cu.W1.N' })],
  ['the-board', 'puts the circuits on each other’s breakers', 'power', () => slip('the-board', { 'lights:0:L': 'cu.W2.L', 'lights:0:N': 'cu.W2.N', 'lights:0:E': 'cu.W2.E', 'power:0:L': 'cu.W1.L', 'power:0:N': 'cu.W1.N', 'power:0:E': 'cu.W1.E' })],
  ['the-board', 'leaves the 6 A breaker', 'power', () => slip('the-board', {}, p => { p.inst.devices.cu.state.ratings.W2 = 6; })],
  ['the-board', 'picks a breaker too big for the cable', 'power', () => slip('the-board', {}, p => { p.inst.devices.cu.state.ratings.W2 = 32; })],
  ['the-board', 'forgets the main earth', 'earth', () => slip('the-board', { 'main:1:E': null })],
  ['dead-certain', 'dives straight in', 'isolated', () => slip('dead-certain', {}, p => { p.log = [{ t: 'way', device: 'cu', way: 'W1', on: false }, { t: 'touch', ref: 'feed:1:L' }]; })],
  ['dead-certain', 'trusts the label', 'isolated', () => slip('dead-certain', {}, p => { p.log = p.log.map(a => a.t === 'way' || a.t === 'lock' ? { ...a, way: 'W2' } : a); })],
  ['dead-certain', 'does not prove the tester again', 'isolated', () => slip('dead-certain', {}, p => { const i = p.log.map(a => a.t).lastIndexOf('prove'); p.log.splice(i, 1); })],
  ['dead-certain', 'leaves the earth off', 'inspection', () => slip('dead-certain', { 'feed:1:E': null })],
  ['one-way', 'treats the switch blue as a neutral', 'switched', () => slip('one-way', { 'drop:0:N': 'rose.N' })],
  ['one-way', 'switches the neutral', 'line', () => slip('one-way', { 'feed:1:L': 'rose.SL', 'feed:1:N': 'rose.LOOP', 'drop:0:L': 'rose.LOOP', 'drop:0:N': 'rose.N' })],
  ['one-way', 'skips the earths', 'inspection', () => slip('one-way', { 'drop:0:E': null })],
  ['one-way', 'does not sleeve the blue', 'sleeve', () => slip('one-way', {}, p => { delete p.inst.sleeves['drop:0:N']; })],
  ['loop-along', 'takes the next hop from switched line', 'rooms', () => slip('loop-along', { 'loop:0:L': 'r1.SL' })],
  ['loop-along', 'does not carry the earth on', 'inspection', () => slip('loop-along', { 'loop:1:E': null })],
  ['stairs', 'puts a strapper on COM', 'either', () => slip('stairs', { 'strap:1:K': 'sw2.COM', 'strap:1:G': 'sw2.L2' })],
  ['stairs', 'forgets the return', 'either', () => slip('stairs', { 'drop:1:N': null })],
  ['long-hall', 'mixes the sides of the intermediate', 'any', () => slip('long-hall', { 's1:1:K': 'mid.B1', 's2:0:B': 'mid.A2' })],
  ['long-hall', 'leaves the grey out of the connector', 'any', () => slip('long-hall', { 's2:0:G': null })],
  ['ring-main', 'never brings the ring home', 'ring', () => slip('ring-main', { 'c4:1:L': null, 'c4:1:N': null, 'c4:1:E': null })],
  ['ring-main', 'forgets one bare wire', 'ring', () => slip('ring-main', { 'c3:1:E': null })],
  ['ring-main', 'swaps a pair at socket 3', 'quiet', () => slip('ring-main', { 'c3:1:L': 's3.N', 'c3:1:N': 's3.L' })],
  ['spur', 'swaps supply and load', 'side', () => slip('spur', { 'spur:1:L': 'fcu.OUT.L', 'spur:1:N': 'fcu.OUT.N', 'tail:0:L': 'fcu.IN.L', 'tail:0:N': 'fcu.IN.N' })],
  ['spur', 'leaves the 13 A fuse in', 'fuse', () => slip('spur', {}, p => { p.inst.devices.fcu.state.fuse = 13; })],
  ['shower-power', 'keeps the 32 A breaker', 'works', () => slip('shower-power', {}, p => { p.inst.devices.cu.state.ratings.W1 = 32; })],
  ['shower-power', 'uses one length of 4 mm²', 'size', () => slip('shower-power', {}, p => { p.inst.cables.c2.csa = 4; })],
  ['shower-power', 'uses a 40 A breaker for 41 amps', 'size', () => slip('shower-power', {}, p => { p.inst.devices.cu.state.ratings.W1 = 40; })],
  ['shower-power', 'swaps supply and load', 'side', () => slip('shower-power', { 'c1:1:L': 'iso.OUT.L', 'c1:1:N': 'iso.OUT.N', 'c2:0:L': 'iso.IN.L', 'c2:0:N': 'iso.IN.N' })],
  ['nail-in-the-wall', 'leaves the bad cable connected', 'quiet', () => slip('nail-in-the-wall', { 'c2:0:L': 's1.L', 'c2:0:E': 's1.E' })],
  ['nail-in-the-wall', 'blames the wrong cable', 'found', () => slip('nail-in-the-wall', {}, p => { p.log.push({ t: 'accuse', fault: null }); })],
  ['nail-in-the-wall', 'takes a tripped breaker as safe', 'isolated', () => slip('nail-in-the-wall', {}, p => { p.log = p.log.filter(a => a.t !== 'lock' && a.t !== 'prove'); })],
  ['switch-on', 'takes Mo’s word for it', 'isolated', () => slip('switch-on', {}, p => { p.log = p.log.filter(a => a.t !== 'measure' && a.t !== 'prove'); })],
  ['switch-on', 'does not prove the tester again', 'isolated', () => slip('switch-on', {}, p => { p.log.splice(p.log.map(a => a.t).lastIndexOf('prove'), 1); })],
  ['switch-on', 'leaves the borrowed neutral', 'quiet', () => slip('switch-on', { 'street:0:N': 'cu.W2.N' })],
  ['switch-on', 'leaves the neutral switched', 'line', () => slip('switch-on', { 'bar:1:L': 'rose.SL', 'bar:1:N': 'rose.LOOP', 'drop:0:N': 'rose.N' })],
  ['switch-on', 'leaves the main earth hanging', 'main', () => slip('switch-on', { 'main:1:E': null })],
  ['switch-on', 'leaves the 32 A breaker', 'cellar', () => slip('switch-on', {}, p => { p.inst.devices.cu.state.ratings.W2 = 32; })],
];
mistakes.push(
  ['no-neutral', 'leaves the neutral out, so it stays asleep', 'awake', () => slip('no-neutral', { 'new:0:K': null })],
  ['no-neutral', 'never lets the lamp hear about it', 'awake', () => slip('no-neutral', { 'new:0:G': null })],
  ['no-neutral', 'swaps live and neutral at the switch', 'line', () => slip('no-neutral', { 'new:1:B': 'sw.N', 'new:1:K': 'sw.L' })],
  ['no-neutral', 'thinks a dark lamp is a dead rose', 'isolated', () => slip('no-neutral', {}, p => { p.log = p.log.filter(a => a.t !== 'measure'); })],
);
describe('classic mistakes', () => {
  it.each(mistakes)('%s: %s fails "%s"', (job, _, goal, play) => {
    const l = level(job), out = failed(l, play());
    const hit = out.find(g => g.id === goal);
    expect(hit, `failed instead: ${out.map(g => g.id).join(', ') || 'nothing'}`).toBeTruthy();
    expect(hit!.hint?.length ?? 0).toBeGreaterThan(40);
  });
  it('covers every wiring job', () => expect(wiring.map(l => l.id).filter(id => !mistakes.some(m => m[0] === id))).toEqual([]));
});

/** It all works, and it would hurt somebody. Every one of these passed once, or could have. */
const dangers: Array<[job: string, slip: string, goal: string, () => Play]> = [
  ['plug-top', 'leaves the brass unearthed', 'inspection', () => slip('plug-top', { 'flex:0:E': null })],
  ['plug-top', 'puts the earth on the live pin', 'inspection', () => slip('plug-top', { 'flex:0:E': 'plug.L' })],
  ['the-board', 'puts the sockets’ earth on the live breaker', 'inspection', () => slip('the-board', { 'power:0:E': 'cu.W2.L' })],
  ['the-board', 'puts the lights’ earth on the live breaker', 'inspection', () => slip('the-board', { 'lights:0:E': 'cu.W1.L' })],
  ['the-board', 'leaves the sockets’ earth off', 'inspection', () => slip('the-board', { 'power:0:E': null })],
  ['dead-certain', 'puts the earth on L', 'inspection', () => slip('dead-certain', { 'feed:1:E': 'new.L' })],
  ['dead-certain', 'leaves the earth off', 'inspection', () => slip('dead-certain', { 'feed:1:E': null })],
  ['one-way', 'puts the switch’s earth on Loop', 'inspection', () => slip('one-way', { 'drop:0:E': 'rose.LOOP' })],
  ['one-way', 'leaves the switch unearthed', 'inspection', () => slip('one-way', { 'drop:1:E': null })],
  ['loop-along', 'puts the new switch’s earth on Loop', 'inspection', () => slip('loop-along', { 'd2:0:E': 'r2.LOOP' })],
  ['loop-along', 'leaves the second room unearthed', 'inspection', () => slip('loop-along', { 'loop:0:E': null })],
  ['stairs', 'puts an earth on COM', 'inspection', () => slip('stairs', { 'strap:0:E': 'sw1.COM' })],
  ['stairs', 'leaves the top switch unearthed', 'inspection', () => slip('stairs', { 'strap:1:E': null })],
  ['long-hall', 'puts the onward earth on a strapper', 'inspection', () => slip('long-hall', { 's2:0:E': 'mid.A1' })],
  ['long-hall', 'leaves the back door unearthed', 'inspection', () => slip('long-hall', { 's2:0:E': null })],
  ['ring-main', 'leaves socket 3 unearthed', 'inspection', () => slip('ring-main', { 'c3:1:E': null, 'c4:0:E': null })],
  ['ring-main', 'leaves the last live end hanging', 'inspection', () => slip('ring-main', { 'c4:1:L': null })],
  ['spur', 'wires the boiler to the supply side', 'isolated', () => slip('spur', { 'tail:0:L': 'fcu.IN.L' })],
  ['spur', 'lets the neutral dodge the switch', 'isolated', () => slip('spur', { 'spur:1:N': 'fcu.OUT.N' })],
  ['spur', 'leaves the boiler unearthed', 'inspection', () => slip('spur', { 'tail:0:E': null })],
  ['shower-power', 'wires the shower to the supply side', 'isolated', () => slip('shower-power', { 'c2:0:L': 'iso.IN.L' })],
  ['shower-power', 'lets the neutral dodge the switch', 'isolated', () => slip('shower-power', { 'c1:1:N': 'iso.OUT.N' })],
  ['shower-power', 'leaves the shower unearthed', 'inspection', () => slip('shower-power', { 'c2:0:E': null })],
  ['nail-in-the-wall', 'leaves one end of the old brown connected', 'inspection', () => slip('nail-in-the-wall', { 'c2:0:L': 's1.L' })],
  ['nail-in-the-wall', 'forgets the new earth', 'inspection', () => slip('nail-in-the-wall', { 'spare:1:E': null })],
  ['switch-on', 'puts the bar switch’s earth on Loop', 'inspection', () => slip('switch-on', { 'drop:0:E': 'rose.LOOP' })],
  ['switch-on', 'wires the street to the supply side', 'treeoff', () => slip('switch-on', { 'outside:0:L': 'fcu.IN.L' })],
  ['switch-on', 'leaves the tree unearthed', 'inspection', () => slip('switch-on', { 'outside:0:E': null })],
];
dangers.push(
  ['no-neutral', 'borrows the earth for a neutral', 'inspection', () => slip('no-neutral', { 'new:0:K': 'rose.E' })],
  ['no-neutral', 'leaves the old brown live and loose in the wall', 'inspection', () => slip('no-neutral', { 'old:0:L': 'rose.LOOP' })],
  ['no-neutral', 'leaves the switch unearthed', 'inspection', () => slip('no-neutral', { 'new:1:E': null })],
  ['no-neutral', 'puts the switch’s earth on Loop', 'inspection', () => slip('no-neutral', { 'new:0:E': 'rose.LOOP' })],
);
const mains = wiring.filter(l => l.chapter !== 'yard');
describe('never call something safe that isn’t', () => {
  it.each(mains.map(l => [l.id, l] as const))('%s: ends with Mo’s inspection', (_, l) => {
    expect(l.goals.at(-1)!.kind).toBe('safe'); expect(l.goals.at(-1)!.optional).toBeFalsy(); expect(l.goals.filter(g => g.kind === 'safe')).toHaveLength(1);
  });
  it('the inspection is explained before the first one', () => expect(mains[0].intro.some(x => /tester/.test(x.text) && /safe/i.test(x.text))).toBe(true));
  it.each(dangers)('%s: %s fails "%s"', (job, _, goal, play) => {
    const l = level(job), out = failed(l, play());
    expect(out.map(g => g.id)).toContain(goal); expect(l.goals.find(g => g.id === goal)!.optional).toBeFalsy();
  });
  it('covers every mains job', () => expect(mains.map(l => l.id).filter(id => !dangers.some(d => d[0] === id))).toEqual([]));
});

describe('other right answers pass too', () => {
  it('board: a 16 A sockets breaker', () => expect(failed(level('the-board'), slip('the-board', {}, p => { p.inst.devices.cu.state.ratings.W2 = 16; }))).toEqual([]));
  it('shower: an isolator fed from the other side is safe, just not neat', () => {
    const l = level('shower-power'), out = failed(l, slip('shower-power', { 'c1:1:L': 'iso.OUT.L', 'c1:1:N': 'iso.OUT.N', 'c2:0:L': 'iso.IN.L', 'c2:0:N': 'iso.IN.N' }));
    expect(out.map(g => g.id)).toEqual(['side']); expect(l.goals.find(g => g.id === 'side')!.optional).toBe(true);
  });
  it('stairs: COM to COM, L1 to L1, L2 to L2', () => {
    const p = slip('stairs', {
      'drop:1:L': 'sw1.L1', 'drop:1:N': 'sw1.L2', 'strap:0:B': 'sw1.COM', 'strap:0:K': 'sw1.L1', 'strap:0:G': 'sw1.L2',
      'strap:1:B': 'sw2.COM', 'strap:1:K': 'sw2.L1', 'strap:1:G': 'sw2.L2',
    });
    expect(failed(level('stairs'), p)).toEqual([]);
  });
  const sleeves = ['sleeveK1', 'sleeveK2', 'sleeveG1', 'sleeveG2'], keep = { 'old:0:L': 'rose.LOOP', 'old:0:N': 'rose.SL', 'old:0:E': 'rose.E', 'old:1:L': 'sw.L', 'old:1:N': 'sw.OUT', 'old:1:E': 'sw.E' };
  it.each([
    ['keeps the old cable, and brings only the neutral down the new one', { ...keep, 'new:0:B': null, 'new:1:B': null, 'new:0:G': null, 'new:1:G': null, 'new:0:E': null, 'new:1:E': null }],
    ['leaves both cables in, side by side', keep],
    ['uses grey for the neutral and black for the switched live', { 'new:0:K': 'rose.SL', 'new:1:K': 'sw.OUT', 'new:0:G': 'rose.N', 'new:1:G': 'sw.N' }],
  ] as Array<[string, Record<string, string | null>]>)('no neutral: %s', (_, landings) => {
    expect(failed(level('no-neutral'), slip('no-neutral', landings)).map(g => g.id).filter(id => !sleeves.includes(id))).toEqual([]);
  });
  it('no neutral: it starts out fast asleep, and says why', () => {
    const l = level('no-neutral'), out = failed(l, { inst: engine.createInstallation(l), log: [] });
    expect(out.find(g => g.id === 'awake')?.hint).toMatch(/asleep/i);
  });
  it('shower: 10 mm² cable', () => expect(failed(level('shower-power'), slip('shower-power', {}, p => { p.inst.cables.c1.csa = p.inst.cables.c2.csa = 10; }))).toEqual([]));
  it('pub: a 16 A cellar breaker', () => expect(failed(level('switch-on'), slip('switch-on', {}, p => { p.inst.devices.cu.state.ratings.W2 = 16; }))).toEqual([]));
  it('nail: splitting the circuit points at one cable', () => {
    const l = level('nail-in-the-wall'), i = engine.createInstallation(l); i.devices.cu.state.ways.W1.on = false;
    const leak = (at: string) => engine.measure(i, 'insulation', `${at}.L`, `${at}.E`).value ?? Infinity;
    expect(leak('s1')).toBeLessThan(1);
    for (const c of ['L', 'N', 'E']) i.landings[`c2:0:${c}`] = null;
    expect(leak('s1')).toBeGreaterThan(1); expect(leak('s2')).toBeLessThan(1);
    for (const c of ['L', 'N', 'E']) i.landings[`c2:1:${c}`] = null;
    expect(leak('s2')).toBeGreaterThan(1);
  });
});

// ── Mo's shed: hands-on lessons ─────────────────────────────

const labs = [...content.levels.filter((l): l is LabLevel => l.kind === 'lab'), content.callouts!.bench];
/** Every position a knob can stop at; just the start if it is locked. */
const stops = (r: LabRange, locked = false) => { if (locked) return [r.start]; const n = r.step ? Math.round((r.max - r.min) / r.step) : 100; return Array.from({ length: n + 1 }, (_, i) => r.min + (r.max - r.min) * i / n); };
describe('lab jobs', () => {
  const steps = labs.flatMap(l => l.steps.map(s => [`${l.id}/${s.id}`, s] as const));
  it('there is one before the first fuse', () => { const ids = content.levels.map(l => l.id); expect(ids.indexOf('watts-watt')).toBe(ids.indexOf('plug-top') - 1); });
  it('there is one before every new tool, wire and word', () => {
    const at = (id: string) => content.levels.findIndex(l => l.id === id);
    for (const [bench, job] of [['inside-a-cable', 'the-board'], ['off-and-dead', 'dead-certain'], ['join-and-loop', 'one-way'], ['ring-bench', 'ring-main'], ['big-amps', 'shower-power'], ['splash-test', 'wet-zones'], ['dead-meters', 'nail-in-the-wall']]) expect(at(bench), bench).toBe(at(job) - 1);
    // Every instrument a job hands you has been held in the shed first.
    for (const l of wiring) for (const m of (l.instruments ?? []).filter(m => m === 'continuity' || m === 'insulation' || m === 'voltage-indicator')) {
      expect(labs.some(b => at(b.id) < at(l.id) && b.steps.some(s => s.kind === 'test' && s.meters.some(x => x.instrument === m))), `${l.id}: ${m}`).toBe(true);
    }
  });
  it('step ids are unique', () => { for (const l of labs) expect(dupes(l.steps.map(s => s.id))).toEqual([]); });
  it.each(steps)('%s', (_, s) => {
    for (const t of [s.ask, s.learned, s.hint]) { expect(t.length).toBeGreaterThan(20); expect(t.length, t).toBeLessThanOrEqual(240); }
    switch (s.kind) {
      case 'dials': {
        const read = (v: number, o: number) => ({ volts: v, amps: ampsThrough(v, o), watts: wattsFrom(v, ampsThrough(v, o)) })[s.target.read], hit = (x: number) => x >= s.target.from && x <= s.target.to;
        for (const r of [s.volts, s.ohms]) expect(stops(r).some(x => Math.abs(x - r.start) < 1e-9), 'starts on a stop').toBe(true);
        expect(s.ohms.min).toBeGreaterThan(0); expect(s.lock ?? []).not.toHaveLength(2);
        expect(hit(read(s.volts.start, s.ohms.start)), 'already there at the start').toBe(false);
        const ways = stops(s.volts, s.lock?.includes('volts')).flatMap(v => stops(s.ohms, s.lock?.includes('ohms')).map(o => read(v, o))).filter(hit);
        expect(ways.length, 'more than one place to stop').toBeGreaterThan(1); break;
      }
      case 'compare': expect(s.tryAtLeast).toBeGreaterThan(1); expect(s.loads.length).toBeGreaterThanOrEqual(s.tryAtLeast); expect(dupes(s.loads.map(l => l.name))).toEqual([]); break;
      case 'work-out': expect(s.tolerance).toBeGreaterThan(0); expect(s.tolerance).toBeLessThan(ampsFrom(s.load.watts, MAINS) * 0.2); break;
      case 'fuse-or-flex': expect(s.fuses.some(f => fuseHolds(f, s.amps.max)), 'one holds').toBe(true); expect(s.fuses.some(f => !fuseHolds(f, s.amps.max)), 'one blows').toBe(true); expect(s.amps.max).toBeGreaterThan(s.flexAmps * 2); expect(s.amps.start).toBeLessThan(s.flexAmps); break;
      case 'pick-fuse': expect(rightFuse(s.load.watts, s.options)).toBe(s.expect); expect(s.options.length).toBeGreaterThan(1); break;
      case 'strip': {
        expect(s.cores.length).toBeGreaterThanOrEqual(2); expect(s.cores.length).toBeLessThanOrEqual(5); expect(dupes(s.cores.map(c => c.id))).toEqual([]);
        const real = { 'twin-earth': ['bare', 'blue', 'brown'], 'three-core-earth': ['bare', 'black', 'brown', 'grey'], flex: ['blue', 'brown', 'green-yellow'], tails: ['blue', 'brown'], single: null }[s.cable];
        if (real) expect(s.cores.map(c => c.colour).sort(), 'what is really in it').toEqual(real); break;
      }
      case 'fetch':
        expect(dupes(s.things.map(t => t.id))).toEqual([]); expect(dupes(s.things.map(t => t.name))).toEqual([]); expect(s.things.length).toBeGreaterThan(1);
        for (const a of s.asks) expect(s.things.map(t => t.id), a.ask).toContain(a.want);
        break;
      case 'test': {
        expect(dupes(s.meters.map(m => m.id))).toEqual([]); expect(dupes(s.spots.map(x => x.id))).toEqual([]);
        if (!s.inOrder) expect(dupes(s.tries.map(t => `${t.meter} ${t.spot} ${t.light ?? ''}`)), 'told apart').toEqual([]);
        if (s.spots.some(x => x.live === 'switch') || s.tries.some(t => t.light)) expect(s.lightSwitch, 'has a light switch to use').toBe(true);
        for (const t of s.tries) {
          const m = s.meters.find(x => x.id === t.meter)!, x = s.spots.find(y => y.id === t.spot)!; expect(m && x, t.say).toBeTruthy();
          const r = benchRead(m, x, t.light === 'on');
          // What Mo says has to agree with what the meter shows.
          if (r.bang) expect(`${s.ask} ${t.say}`, 'a bang is asked for, never a surprise').toMatch(/screen/);
          else if (r.lie) expect(t.say).toMatch(/It said/);
          else if (m.instrument === 'voltage-indicator') expect(t.say).toMatch(r.display === '230 V' ? /\blive\b|lights/i : /dead|dark|nothing|no lights/i);
          else if (m.instrument === 'continuity') expect(t.say).toMatch(r.display === 'OL' ? /\bOL\b|isn’t/ : /joined up/i);
          else expect(t.say).toMatch(r.display.startsWith('>') ? /over 999|huge/i : /hardly|tiny/i);
        }
        break;
      }
      case 'lock-off': expect(s.ways).toContain(s.want); expect(dupes(s.ways)).toEqual([]); expect(s.ways.length).toBeLessThan(6); expect(content.characters.map(c => c.id)).toContain(s.who); break;
      case 'join': expect(s.lamps.length).toBeGreaterThan(1); expect(s.lamps.length).toBeLessThan(s.as === 'loop' ? 4 : 5); expect(dupes(s.lamps)).toEqual([]); break;
      case 'tag':
        expect(dupes(s.tags)).toEqual([]); expect(dupes(s.wires.map(x => x.id))).toEqual([]);
        for (const x of s.wires) { expect(s.tags, x.job).toContain(x.want); expect(x.why.length).toBeGreaterThan(20); if (s.how === 'sleeve') expect(x.live, `${x.job}: a live wears brown, and nothing else does`).toBe(x.want === 'Brown'); }
        for (const t of s.tags) expect(s.wires.some(x => x.want === t), `${t}: somebody needs it`).toBe(true);
        break;
      case 'breaker': {
        const one = ampsFrom(s.load.watts, MAINS), both = one + ampsFrom(s.extra.watts, MAINS);
        expect(one, 'copes with the first thing').toBeLessThan(s.rating); expect(both, 'a real one would surely trip on this').toBeGreaterThan(s.rating * 1.45);
        for (const x of Object.values(s.says)) { expect(x.length).toBeGreaterThan(20); expect(x.length, x).toBeLessThanOrEqual(200); }
        expect(s.says.off).toMatch(/^Down is off.*green/); expect(s.says.on).toMatch(/^Up is on.*red.*danger/); expect(s.says.tripped).toMatch(/partway/); expect(s.says.reset).toMatch(/down to off first, then up/);
        // Makers differ, so none of it is called a rule, and the tester has the last word.
        expect(s.learned).toMatch(/Makers differ/); expect(s.learned).toMatch(/tester have the last word/); break;
      }
      case 'ring': {
        const amps = s.loads.map(l => ampsFrom(l.watts, MAINS)), all = amps.reduce((a, b) => a + b, 0), cap = CARRIES[s.csa]!, most = (gap: number | null) => Math.max(...ringAmps(amps, gap));
        expect(s.sockets).toHaveLength(s.loads.length); expect(dupes(s.sockets)).toEqual([]); expect(dupes(s.loads.map(l => l.name))).toEqual([]);
        expect(all, 'more than the cable can take').toBeGreaterThan(cap); expect(all, 'and the breaker sits happy').toBeLessThan(s.breaker); expect(most(null), 'a whole ring copes').toBeLessThan(cap);
        for (const l of s.loads) expect(ampsFrom(l.watts, MAINS), l.name).toBeLessThanOrEqual(13);
        // Every number Mo says is the one on the meter.
        const says = (n: number) => expect(s.learned).toMatch(new RegExp(`\\b${Math.round(n)}\\b`));
        says(all); if (s.goal === 'one-way') { says(cap); says(s.breaker); expect(s.ask).toContain(`${s.csa} mm²`); } if (s.goal === 'bring-home') says(most(null)); if (s.goal === 'gap') expect(most(0)).toBeCloseTo(all);
        break;
      }
      case 'size-up': {
        const pairs = s.breakers.flatMap(b => s.cables.map(c => [b, c, sizeUp(s.load.watts, b, c)] as const)), right = pairs.filter(p => p[2] === 'right');
        expect(right, 'one right answer to find').toHaveLength(1); expect(pairs.length, 'and something to get wrong').toBeGreaterThan(1); expect(dupes([...s.breakers, ...s.cables].map(String))).toEqual([]);
        // What each cable carries is on show or said, never guessed.
        for (const c of s.cables) expect(`${s.ask} ${s.learned}`).toMatch(new RegExp(`\\b${CARRIES[c]}\\b`));
        expect(`${s.ask} ${s.hint}`, 'the amps').toMatch(new RegExp(`\\b${Math.round(ampsFrom(s.load.watts, MAINS))}\\b`));
        break;
      }
      case 'splash': {
        expect(dupes(s.fittings.map(f => f.id))).toEqual([]); expect(dupes(s.fittings.map(f => f.name))).toEqual([]); expect(dupes(s.tries.map(t => `${t.fitting} ${t.water}`))).toEqual([]);
        for (const f of s.fittings) { expect(Number(/IP(?:X|\d)(\d)/.exec(f.name)?.[1] ?? 0), `${f.name}: its label`).toBe(f.ip); expect(s.tries.some(t => t.fitting === f.id), `${f.name} gets wet`).toBe(true); }
        for (const t of s.tries) { const f = s.fittings.find(x => x.id === t.fitting)!; expect(f, t.fitting).toBeTruthy(); expect(t.say, `${f.name}, ${t.water}`).toMatch(staysDry(f.ip, t.water) ? /^Still lit/ : /^Bang\./); }
        expect(new Set(s.tries.map(t => staysDry(s.fittings.find(f => f.id === t.fitting)!.ip, t.water))).size, 'some cope and some don’t').toBe(2); break;
      }
      case 'zones': {
        // The same five places as Des's bathroom, each found once.
        const real = content.levels.flatMap(l => l.kind === 'place' && l.scene === 'bathroom-zones' ? l.slots.map(x => x.id) : []);
        expect(s.places.map(p => p.slot)).toEqual(real); for (const p of s.places) { expect(p.says.length).toBeGreaterThan(20); expect(p.says.length, p.says).toBeLessThanOrEqual(200); }
        const on = (slot: string) => s.places.find(p => p.slot === slot)!.says; expect(on('zone-0')).toMatch(/12 volts at most.*IPX7/); expect(on('zone-1')).toMatch(/2\.25 metres.*IPX4/); expect(on('zone-2')).toMatch(/0\.6 metres.*IPX4/); break;
      }
    }
  });
  it('no bench gives away the real shower’s breaker or cable', () => {
    const job = level('shower-power').solution;
    for (const l of labs) for (const s of l.steps) if (s.kind === 'size-up') for (const b of s.breakers) for (const c of s.cables) if (sizeUp(s.load.watts, b, c) === 'right') { expect(b).not.toBe(job.ratings!['cu.W1']); expect(c).not.toBe(job.csa!.c1); }
  });
  it('the part about wet skin comes before any splashing about, and never blames the water', () => {
    const l = labs.find(x => x.id === 'splash-test')!; expect(l.steps.slice(0, 2).map(s => s.kind)).toEqual(['dials', 'dials']); expect(l.steps[0].ask).toMatch(/not a person/); expect(l.intro.every(x => x.mood === 'thinking')).toBe(true);
  });
  it('up and down are said the first time a breaker is switched', () => expect(level('the-board').coach!.at(-1)!.text).toMatch(/up is on and down is off/));
});

/** Never ask for a number the player can't work out from the board. */
describe('every size can be worked out', () => {
  it('the fuse we expect is the one the shed teaches you to pick', () => {
    for (const l of wiring) for (const g of l.goals) if (g.kind === 'fuse-ok') {
      const fused = l.devices.find(d => d.id === g.device)!, loads = l.devices.filter(d => d.type === 'appliance' && /\d k?W/.test(d.label ?? ''));
      expect(loads.some(d => rightFuse(d.props!.load!.watts, fused.props!.fuseOptions!) === g.expect), `${l.id}: no labelled load leads to ${g.expect} A`).toBe(true);
    }
  });
  it('a breaker is only chosen where the watts are on show', () => {
    for (const l of wiring) if (l.devices.some(d => d.props?.ways?.some(w => (w.ratingOptions?.length ?? 0) > 1))) expect(l.devices.some(d => d.props?.load && /\d k?W/.test(d.label ?? '')), l.id).toBe(true);
  });
});

// ── Everything points at something real ─────────────────────

const codexIds = content.codex.map(c => c.id), people = content.characters.map(c => c.id);
const ADDRESSES = ['The Yard', 'The Lamp & Flag', ...Array.from({ length: 13 }, (_, i) => `No. ${i + 1}`)];
describe('references', () => {
  it('ids are unique', () => {
    expect(dupes(content.levels.map(l => l.id))).toEqual([]); expect(dupes(codexIds)).toEqual([]); expect(dupes(people)).toEqual([]);
    expect(dupes(content.quiz.map(q => q.id))).toEqual([]); expect(dupes(content.quiz.map(q => q.q))).toEqual([]);
    for (const l of wiring) for (const ids of [l.devices, l.cables, l.goals, l.wires ?? [], l.faults ?? []].map(x => x.map(y => y.id))) expect(dupes(ids), l.id).toEqual([]);
  });
  it('chapters list every job once, in order', () => {
    expect(content.chapters.flatMap(c => c.levels)).toEqual(content.levels.map(l => l.id));
    for (const c of content.chapters) for (const id of c.levels) expect(content.levels.find(l => l.id === id)!.chapter).toBe(c.id);
    expect(content.levels).toHaveLength(25);
  });
  it.each([...content.levels, ...extras].map(l => [l.id, l] as const))('%s: people, pages and address exist', (_, l) => {
    const lines = [...l.intro, ...(l.outro ?? []), ...Object.values(l.reactions ?? {}).flatMap(x => x ?? [])];
    for (const x of lines) expect(people).toContain(x.who);
    if (l.client) expect(people).toContain(l.client);
    expect(ADDRESSES).toContain(l.address);
    for (const u of l.unlocks) expect(codexIds, u).toContain(u);
  });
  it.each(byId)('%s: every device, terminal and cable end resolves', (_, l) => {
    const terms = new Set(l.devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`))), devs = new Set(l.devices.map(d => d.id));
    const ends = new Set(l.cables.flatMap(c => [0, 1].flatMap(n => c.cores.map(k => `${c.id}:${n}:${k.id}`))));
    const term = (t: string) => expect([...terms], t).toContain(t), dev = (d: string) => expect([...devs], d).toContain(d), end = (e: string) => expect([...ends], e).toContain(e);
    const way = (ref: string) => { const [d, w] = ref.split('.'); dev(d); if (w) expect(l.devices.find(x => x.id === d)!.props?.ways?.map(x => x.id), ref).toContain(w); };
    for (const c of l.cables) for (const e of c.ends) for (const [k, t] of Object.entries(e.landed ?? {})) { expect(c.cores.map(x => x.id)).toContain(k); term(t); }
    for (const w of [...(l.wires ?? []), ...(l.solution.wires ?? [])]) { term(w.from); term(w.to); }
    for (const id of l.solution.removeWires ?? []) expect(l.wires?.map(w => w.id)).toContain(id);
    for (const [e, t] of Object.entries(l.solution.landings ?? {})) { end(e); if (t) term(t); }
    for (const [e, c] of Object.entries(l.solution.sleeves ?? {})) { end(e); expect(l.sleevePalette).toContain(c); }
    for (const [ref, a] of Object.entries(l.solution.ratings ?? {})) { way(ref); const [d, w] = ref.split('.'); expect(l.devices.find(x => x.id === d)!.props!.ways!.find(x => x.id === w)!.ratingOptions).toContain(a); }
    for (const [d, f] of Object.entries(l.solution.fuses ?? {})) { dev(d); expect(l.devices.find(x => x.id === d)!.props!.fuseOptions).toContain(f); }
    for (const [c, a] of Object.entries(l.solution.csa ?? {})) expect(l.cables.find(x => x.id === c)!.csaOptions).toContain(a);
    for (const f of l.faults ?? []) if ('cable' in f) expect(l.cables.map(c => c.id)).toContain(f.cable);
    for (const g of l.goals) switch (g.kind) {
      case 'truth-table': for (const r of g.rows) { Object.keys(r.set).forEach(way); [...(r.working ?? []), ...(r.dead ?? [])].forEach(dev); } break;
      case 'works': case 'polarity': case 'earthed': case 'fuse-ok': dev(g.device); break;
      case 'switch-in-line': dev(g.switch); break;
      case 'sleeved': end(g.coreEnd); expect(l.sleevePalette).toContain(g.colour); break;
      case 'ring': for (const c of g.cables) expect(l.cables.map(x => x.id)).toContain(c); break;
      case 'cable-ok': expect(l.cables.map(x => x.id)).toContain(g.cable); break;
      case 'rating-ok': way(`${g.device}.${g.way}`); for (const c of g.circuit) expect(l.cables.map(x => x.id)).toContain(c); break;
      case 'fault-found': expect(l.faults?.map(f => f.id)).toContain(g.fault); break;
      case 'measure': expect(l.instruments).toContain(g.instrument); break;
      case 'joined': term(g.a); term(g.b); break;
      case 'isolated-by': dev(g.device); dev(g.switch); break;
    }
    const until = (u: CoachUntil) => { if (u === 'tap') return; if ('landed' in u) end(u.landed); if ('land' in u) for (const [e, t] of u.land) { end(e); term(t); expect(l.solution.landings?.[e], e).toBe(t); } if ('atLeast' in u) expect(l.solution.csa?.[u.atLeast[0]]).toBe(u.atLeast[1]); if ('wired' in u) for (const t of u.wired) expect([...terms, ...devs]).toContain(t); if ('switched' in u) way(u.switched); if ('goal' in u) expect(l.goals.map(g => g.id)).toContain(u.goal); if ('isolation' in u) expect(l.startsLive, 'only a live job has anything to isolate').toBe(true); };
    for (const c of l.coach ?? []) { until(c.until); if (c.until !== 'tap' && 'landed' in c.until) expect(c.point, 'points at the screw it is waiting for').toBe(l.solution.landings?.[c.until.landed]); if (c.point) expect([...terms, ...devs, ...ends, ...l.cables.map(x => x.id)], c.point).toContain(c.point); }
    expect(l.hints).toHaveLength(3);
  });
  it('hotspots, slots and drawings exist', () => {
    const drawn = (heading: string, sheet: string) => sheet.split('\n## ').filter(s => s.startsWith(heading)).join('\n');
    for (const l of content.levels) {
      if (l.kind === 'spot') { for (const h of l.hazards) expect(drawn(`${l.scene}: hazards`, spotSheet)).toContain(`\`${h.id}\``); for (const h of l.redHerrings) expect(drawn(`${l.scene}: safe`, spotSheet)).toContain(`\`${h.id}\``); }
      if (l.kind === 'place') {
        const slots = l.slots.map(s => s.id); expect(dupes([...slots, ...l.items.map(i => i.id)])).toEqual([]);
        for (const s of slots) expect(drawn(`${l.scene}: slots`, spotSheet)).toContain(`\`${s}\``);
        for (const i of l.items) { expect(drawn('Item art', spotSheet)).toContain(`\`${i.art}\``); expect(i.allowed.length).toBeGreaterThan(0); for (const a of i.allowed) expect(slots).toContain(a); }
      }
    }
    for (const c of content.codex) {
      for (const r of c.related ?? []) { expect(codexIds, `${c.id} → ${r}`).toContain(r); expect(r).not.toBe(c.id); }
      if (c.diagram) { const art = c.diagram.art, part = drawn(art, pinSheet) || (TERMINALS[art as keyof typeof TERMINALS] ?? []).map(t => `\`${t.id}\``).join(); expect(part, art).not.toBe(''); for (const p of c.diagram.pins) expect(part, `${c.id}.${p.id}`).toContain(`\`${p.id}\``); }
    }
  });
  it('every Sparkopedia page is stamped by some job or reachable from one that is', () => {
    const seen = new Set([...content.levels, content.callouts!.bench].flatMap(l => l.unlocks));
    for (const id of seen) for (const r of content.codex.find(c => c.id === id)?.related ?? []) seen.add(r); // a Set visits what is added on the way
    expect(codexIds.filter(id => !seen.has(id))).toEqual([]);
  });
});

// ── Room on the board ───────────────────────────────────────

const sizes = new Map([...sizeSheet.matchAll(/^\| (.+?) \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|$/gm)].map(m => [m[1].replace(/`/g, ''), m.slice(2).map(Number)]));
const box = (d: DeviceSpec) => {
  const ways = d.props?.ways?.length ?? 0, half = Math.max(230, 156 + (d.props?.boardRcd ? 84 : 0) + 66 * ways) / 2;
  const [l, r, u, b] = d.type === 'consumer-unit' ? [half, half, 120, 120] : sizes.get(d.type)!;
  return { id: d.id, x0: d.x - l, x1: d.x + r, y0: d.y - u, y1: d.y + b };
};
describe('layout', () => {
  it.each([...byId, ...callById])('%s: nothing overlaps', (_, l) => {
    const all = l.devices.map(box), GAP = 14;
    for (const a of all) {
      expect(a.x0 >= 10 && a.x1 <= l.board.w - 10 && a.y0 >= 10 && a.y1 <= l.board.h - 10, `${a.id} fits on the board`).toBe(true);
      for (const b of all) if (a !== b) expect(a.x1 + GAP <= b.x0 || b.x1 + GAP <= a.x0 || a.y1 + GAP <= b.y0 || b.y1 + GAP <= a.y0, `${a.id} over ${b.id}`).toBe(true);
    }
    const loose: Array<{ at: string; x: number; y: number }> = [], ends: typeof loose = [];
    for (const c of l.cables) c.ends.forEach((e, n) => {
      const at = `${c.id}:${n}`; ends.push({ at, x: e.x, y: e.y });
      if (c.cores.some(k => !e.landed?.[k.id])) loose.push({ at, x: e.x, y: e.y });
      expect(e.x > 20 && e.x < l.board.w - 20 && e.y > 20 && e.y < l.board.h - 20, `${at} on the board`).toBe(true);
      for (const a of all) expect(e.x < a.x0 - 10 || e.x > a.x1 + 10 || e.y < a.y0 - 10 || e.y > a.y1 + 10, `${at} on top of ${a.id}`).toBe(true);
    });
    ends.forEach((a, i) => ends.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.at} on ${b.at}`).toBeGreaterThan(45)));
    loose.forEach((a, i) => loose.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.at} crowds ${b.at}`).toBeGreaterThanOrEqual(200)));
  });
  it.each([...byId, ...callById])('%s: no cable runs behind an accessory', (_, l) => {
    const all = l.devices.map(box);
    for (const c of l.cables) {
      const pts = [c.ends[0], ...(c.path ?? []).map(([x, y]) => ({ x, y })), c.ends[1]];
      for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.02) {
        const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t;
        expect(x > 8 && x < l.board.w - 8 && y > 8 && y < l.board.h - 8, `${c.id} leaves the board`).toBe(true);
        for (const a of all) expect(x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1, `${c.id} behind ${a.id}`).toBe(false);
      }
    }
  });
});

// ── Words ───────────────────────────────────────────────────

describe('words', () => {
  const strings: Array<[string, string]> = [];
  const walk = (v: unknown, at: string) => { if (typeof v === 'string') strings.push([at, v]); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`); };
  walk(content, 'content');
  const find = (re: RegExp) => strings.filter(([, s]) => re.test(s)).map(([at, s]) => `${at}: ${s}`);
  it('no em dashes, straight quotes or emoji', () => { expect(find(/—|–/)).toEqual([]); expect(find(/['"]/)).toEqual([]); expect(find(/\p{Extended_Pictographic}/u)).toEqual([]); });
  it('British spelling', () => expect(find(/\b(color|colors|center|gray|ampere?s? meter|outlet box|aluminum|neutralize|license plate)\b/i)).toEqual([]));
  it('speech is short enough for a bubble', () => {
    for (const l of [...content.levels, ...extras]) for (const x of [...l.intro, ...(l.outro ?? [])]) expect(x.text.length, `${l.id}: ${x.text}`).toBeLessThanOrEqual(260);
    for (const l of wiring) { for (const c of l.coach ?? []) expect(c.text.length, c.text).toBeLessThanOrEqual(200); for (const h of l.hints) expect(h.length, h).toBeLessThanOrEqual(260); }
  });
  it('someone has something to say, whatever happens', () => {
    for (const l of [...wiring, ...calls]) {
      const breakers = l.devices.some(d => d.type === 'consumer-unit');
      for (const k of ['bang', 'works', ...(breakers ? ['trip'] as const : [])] as const) expect(l.reactions?.[k]?.length ?? 0, `${l.id}.${k}`).toBeGreaterThanOrEqual(2);
      for (const x of Object.values(l.reactions ?? {}).flat()) expect(x.text.length, x.text).toBeLessThanOrEqual(110);
    }
  });
  it('the first line of the lesson is short, and stands alone', () => {
    for (const l of [...content.levels, ...extras]) { const first = /^[\s\S]+?[.!?](?:\*\*)?(?=\s|$)/.exec(l.debrief)![0]; expect(first.replace(/\*\*/g, '').length, `${l.id}: ${first}`).toBeLessThanOrEqual(95); expect(first.split('**').length % 2, first).toBe(1); }
  });
  it('bold marks are balanced', () => expect(strings.filter(([, s]) => (s.split('**').length - 1) % 2).map(x => x[0])).toEqual([]));
});

/** Somebody who does exactly what the coach says, line by line, reading the tester for real as they go. */
function follow(l: WiringLevel, first: Action[]) {
  const inst = engine.createInstallation(l), log: Action[] = [], cu = inst.devices.cu, answer = solved(l), stuck: string[] = [], shown: string[] = [];
  const act = (a: Action) => {
    if (a.t === 'way') cu.state.ways[a.way].on = a.on;
    if (a.t === 'main') cu.state.on = a.on;
    if (a.t === 'lock') cu.state.ways[a.way].locked = true;
    log.push(a.t === 'measure' ? { ...a, value: engine.measure(inst, a.instrument, a.a, a.b).value } : a);
  };
  const goal = (id: string) => engine.checkGoals(l, inst, log).some(g => g.id === id && g.pass);
  const met = (u: CoachUntil) => u !== 'tap' && ('isolation' in u ? engine.isolation(l, log).steps.find(s => s.id === u.isolation)!.done : 'action' in u ? log.some(a => a.t === u.action) : 'landed' in u ? !!inst.landings[u.landed] : 'land' in u ? u.land.every(([e, t]) => inst.landings[e] === t) : 'goal' in u && goal(u.goal));
  const right = l.solution.log?.find(a => a.t === 'way')?.way ?? 'W1', pairs = { 'dead-ln': ['L', 'N'], 'dead-le': ['L', 'E'], 'dead-ne': ['N', 'E'] } as Record<string, string[]>;
  const land = (end: string) => { act({ t: 'touch', ref: end }); inst.landings[end] = answer.inst.landings[end]; };
  for (const c of l.coach!) {
    const u = c.until; if (met(u) || u === 'tap') continue; shown.push(c.text);
    if ('action' in u) act(u.action === 'power-on' ? { t: 'power-on' } : first.find(a => a.t === u.action)!);
    else if ('land' in u) u.land.forEach(([e]) => land(e));
    else if ('landed' in u) land(u.landed);
    else if ('goal' in u) { const m = l.solution.log?.find(a => a.t === 'measure' && a.instrument === l.goals.flatMap(g => g.id === u.goal && g.kind === 'measure' ? [g.instrument] : [])[0]); if (m) act(m); else Object.keys(l.solution.landings ?? {}).forEach(land); }
    else if ('isolation' in u) {
      const at = c.point?.slice(0, c.point.lastIndexOf('.')), two = pairs[u.isolation];
      if (two) {
        // A ceiling rose calls its live one Loop.
        const loop = l.devices.some(d => d.id === at && d.type === 'ceiling-rose'), [a, b] = two.map(t => `${at}.${loop && t === 'L' ? 'LOOP' : t}`);
        expect([a, b], 'points at a terminal in the pair it names').toContain(c.point); act({ t: 'measure', instrument: 'voltage-indicator', a, b, value: null });
      }
      else act(u.isolation === 'off' ? { t: 'way', device: 'cu', way: right, on: false } : u.isolation === 'lock' ? { t: 'lock', device: 'cu', way: right } : { t: 'prove' });
    }
    if (!met(u)) stuck.push(c.text);
  }
  const left = engine.isolation(l, log).steps.filter(s => !s.done).map(s => s.id);
  Object.keys(l.solution.landings ?? {}).forEach(land); // and then the rest of the job
  return { stuck, shown, left, isolated: goal('isolated') };
}
const wrong: Action[] = [{ t: 'way', device: 'cu', way: 'W2', on: false }, { t: 'lock', device: 'cu', way: 'W2' }], spotOn: Action[] = [{ t: 'way', device: 'cu', way: 'W1', on: false }, { t: 'lock', device: 'cu', way: 'W1' }];

describe('doing what the coach says', () => {
  const live = wiring.filter(l => l.startsLive), steps = ['prove-before', 'dead-ln', 'dead-le', 'dead-ne', 'prove-after'];
  it.each(live.map(l => [l.id, l] as const))('%s: every line moves on, and the circuit ends up isolated', (_, l) => {
    for (const first of [wrong, spotOn]) { const r = follow(l, first); expect(r.stuck).toEqual([]); expect(r.left).toEqual([]); expect(r.isolated, 'nothing touched too soon').toBe(true); }
  });
  it.each(live.map(l => [l.id, l] as const))('%s: has a line for each step, and none that waits for hands to go in', (_, l) => {
    const asks = l.coach!.map(c => c.until);
    expect(asks.flatMap(u => u !== 'tap' && 'isolation' in u ? [u.isolation as string] : []).filter(s => steps.includes(s))).toEqual(steps);
    // A line that waits for a tap never ticks itself off, and then Mo says the job isn't finished when it is.
    expect(asks).not.toContain('tap');
    expect(asks).not.toContainEqual({ action: 'touch' }); expect(asks).not.toContainEqual({ action: 'measure' });
  });
  it('No Way Home only wakes up on Mo’s last wire, so nothing is skipped on the way', () => {
    const l = level('no-neutral'), i = engine.createInstallation(l), lands = l.coach!.flatMap(c => typeof c.until === 'object' && 'land' in c.until ? c.until.land : []), old: Record<string, string> = { B: 'L', G: 'N', E: 'E' };
    expect(lands.map(([e]) => e).sort()).toEqual(Object.keys(l.solution.landings!).filter(e => e.startsWith('new')).sort());
    lands.forEach(([e, t], n) => {
      expect(failed(l, { inst: i, log: solved(l).log }).some(g => g.id === 'awake'), `before ${e}`).toBe(true);
      const [, end, core] = e.split(':'); if (old[core]) i.landings[`old:${end}:${old[core]}`] = null; i.landings[e] = t;
      if (n === lands.length - 1) expect(failed(l, { inst: i, log: solved(l).log }).map(g => g.id).filter(id => !id.startsWith('sleeve'))).toEqual([]);
    });
  });
  it('Dead Certain lets you find the label is a liar, and skips that if you guessed right', () => {
    const l = level('dead-certain'), a = follow(l, wrong).shown.length, b = follow(l, spotOn).shown.length; expect(a).toBe(l.coach!.length); expect(b).toBe(a - 2);
  });
});

/** Everything a player reads in a job, in the order they meet it. */
const said = (list: Array<string | undefined>) => list.filter((t): t is string => !!t);
const onBench = (s: LabStep): string[] => {
  switch (s.kind) {
    case 'strip': return [s.name, ...s.cores.flatMap(c => [c.name, c.says])];
    case 'fetch': return [...s.things.map(t => t.name), ...s.asks.flatMap(a => [a.ask, a.why]), ...s.things.map(t => t.says)];
    case 'test': return [...s.meters.map(m => m.name), ...s.spots.map(x => x.name), ...s.tries.map(t => t.say)];
    case 'lock-off': return [...s.ways, s.onTry, s.onLocked];
    case 'join': return s.lamps;
    case 'breaker': return [s.label, s.load.name, s.says.off, s.says.on, s.extra.name, s.says.tripped, s.says.reset];
    case 'ring': return [...s.sockets, ...s.loads.map(l => l.name)];
    case 'compare': return s.loads.map(l => l.name);
    case 'work-out': case 'pick-fuse': case 'size-up': return [s.load.name];
    case 'splash': return [...s.fittings.flatMap(f => [f.name, f.says]), ...s.tries.map(t => t.say)];
    case 'zones': return s.places.flatMap(p => [p.name, p.says]);
    case 'tag': return [...s.tags, ...s.wires.map(x => x.job), ...s.wires.map(x => x.why)];
    default: return [];
  }
};
function reading(l: Level): string[] {
  const first = l.intro.map(x => x.text), last = [...(l.outro ?? []).map(x => x.text), l.debrief, l.realLife];
  switch (l.kind) {
    case 'wiring': return said([
      ...first, ...l.goals.map(g => g.text), ...(l.coach ?? []).map(c => c.text), ...l.goals.map(g => g.hint), ...l.hints,
      ...Object.values(l.reactions ?? {}).flat().map(x => x.text), ...last,
    ]);
    case 'lab': return said([...first, ...l.steps.flatMap(x => [x.ask, ...onBench(x), x.hint, x.learned]), ...last]);
    case 'spot': return said([...first, ...l.hazards.flatMap(h => [h.title, h.why, h.fix]), ...l.redHerrings.map(h => h.why), ...last]);
    case 'place': return said([...first, ...l.slots.map(x => x.label), ...l.items.flatMap(i => [i.label, i.why]), ...last]);
  }
}
/** Names and tags on the board, the title and the promise: read before anybody has explained anything. */
const signs = (l: Level): string[] => [l.title, l.learn, ...(l.kind === 'wiring' ? [...l.devices.map(d => d.label ?? ''), ...l.cables.flatMap(c => c.ends.map(e => e.tag ?? ''))] : [])];

describe('trade words', () => {
  const at = (id: string) => content.levels.findIndex(l => l.id === id), using = (list: string[], re: RegExp) => list.filter(t => re.test(t));
  it('each is in the list once, taught by a real job', () => { expect(dupes(words.map(w => w.word))).toEqual([]); for (const w of words) expect(at(w.job), w.word).toBeGreaterThanOrEqual(0); });
  it.each(words.map(w => [w.word, w] as const))('%s: no job uses it before the one that explains it', (_, w) => {
    expect(content.levels.slice(0, at(w.job)).flatMap(l => using([...signs(l), ...reading(l)], w.uses).map(t => `${l.id}: ${t}`))).toEqual([]);
  });
  it.each(words.map(w => [w.word, w] as const))('%s: explained the first time it comes up', (_, w) => {
    const first = reading(content.levels[at(w.job)]).find(t => w.uses.test(t)); expect(first, `${w.job} never says it`).toBeTruthy(); expect(first).toMatch(w.taught);
  });
  it('book words stay in the book', () => expect([...content.levels, ...extras].flatMap(l => using([...signs(l), ...reading(l)], bookWords).map(t => `${l.id}: ${t}`))).toEqual([]));
  it('the quiz only asks in words the player has met', () => {
    expect(content.quiz.flatMap(q => words.filter(w => at(w.job) > at(q.after!) && w.uses.test(`${q.q} ${q.options[q.answer]}`)).map(w => `${q.id} (after ${q.after}) says “${w.word}”, taught in ${w.job}`))).toEqual([]);
  });
  it('a hint for something not done yet says enough, and not too much', () => {
    for (const l of [...wiring, ...content.callouts!.cases.map(c => ({ ...c, goals: c.circuit.goals }))]) for (const g of l.goals) { expect(g.hint.length, `${l.id}.${g.id}`).toBeLessThanOrEqual(260); expect(g.hint.length, `${l.id}.${g.id}`).toBeGreaterThanOrEqual(80); }
  });
});

describe('quiz', () => {
  it('has plenty, over at least six topics', () => { expect(content.quiz.length).toBeGreaterThanOrEqual(60); expect(new Set(content.quiz.map(q => q.topic)).size).toBeGreaterThanOrEqual(6); });
  it.each(content.quiz.map(q => [q.id, q] as const))('%s is well formed', (_, q) => {
    expect(q.options.length).toBeGreaterThanOrEqual(3); expect(dupes(q.options)).toEqual([]); expect(q.options[q.answer]).toBeTruthy(); expect(q.why.length).toBeGreaterThan(40);
    expect(content.levels.map(l => l.id), 'taught by a job').toContain(q.after);
    expect(q.options.join('|')).not.toMatch(/all of the above|none of the above|both [A-D]\b/i); // the game shuffles them
  });
});
describe('Sparkopedia', () => {
  it('has pages in every group', () => {
    expect(content.codex.length).toBeGreaterThanOrEqual(30);
    expect(new Set(content.codex.map(c => c.group))).toEqual(new Set(['Basics', 'At the board', 'Lighting', 'Sockets & power', 'Safety', 'Testing', 'Tools', 'Rules']));
  });
});
