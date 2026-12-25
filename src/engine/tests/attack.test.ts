/**
 * Take every mains job's good answer, move its wires about, and check that nothing dangerous can pass.
 * "Dangerous" is worked out here from solve() and a plain copper graph, not from inspect(), so a blind spot
 * in one is not a blind spot in both.
 *
 * Every run tries each single wrong wire, and a sample of the pairs. To try every pair (a few minutes):
 *   FUZZ=1 npx vitest run src/engine/tests/attack.test.ts        or FUZZ=spur,switch-on for named jobs
 *   PowerShell: $env:FUZZ=1; npx vitest run src/engine/tests/attack.test.ts
 */
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { terminalsOf } from '../../shared/devices';
import type { DeviceSpec, Installation, SimEvent, WiringLevel } from '../../shared/types';
import { engine } from '../index';
import { powerUp } from './kit';
import { smartJob } from './smart';

// the project has no Node types, and this is all we need of them
declare const process: { env: Record<string, string | undefined> };
const LONG = process.env.FUZZ;
const mains = [...content.levels.filter((l): l is WiringLevel => l.kind === 'wiring' && !l.devices.some(d => d.type === 'battery')), smartJob(), smartJob({ neighbour: true })];
const byId = mains.map(l => [l.id, l] as const);
const PROTECTION: SimEvent['kind'][] = ['mcb-trip', 'rcd-trip', 'fuse-blown', 'main-fuse-blown'];
const ISOLATORS = ['fcu', 'dp-switch', 'cooker-switch'];
const SWITCHES = ['switch-1way', 'switch-2way', 'switch-intermediate', 'pull-cord', 'switch-smart', 'socket', ...ISOLATORS];

/** Which points are joined by copper, with the named switches off. Loads and faults are left out. */
function copper(inst: Installation, off: string[] = [], { breakers = true, main = true, neutrals = true, without = [] as string[] } = {}) {
  const up = new Map<string, string>();
  const find = (x: string): string => { const p = up.get(x); return p === undefined ? x : find(p); };
  const tie = (a: string, b: string) => { const [x, y] = [find(a), find(b)]; if (x !== y) up.set(x, y); };
  for (const { spec: d } of Object.values(inst.devices)) {
    const t = (id: string) => `${d.id}.${id}`;
    const on = !off.includes(d.id);
    if (d.type === 'supply') { tie(t('L'), 'L'); tie(t('N'), 'N'); tie(t('E'), 'E'); }
    if (d.type === 'plug-13a') { tie(t('L'), 'L'); tie(t('N'), 'N'); tie(t('E'), 'E'); }
    if (d.type === 'consumer-unit') {
      if (!Object.values(inst.devices).some(x => x.spec.type === 'supply')) { tie(t('IN.L'), 'L'); tie(t('IN.N'), 'N'); tie(t('IN.E'), 'E'); }
      for (const w of d.props!.ways!.filter(x => x.kind !== 'spare')) {
        if (breakers && main) tie(t('IN.L'), t(`${w.id}.L`));
        else if (breakers) tie(t('busbar'), t(`${w.id}.L`));
        if (neutrals) tie(t(main ? 'IN.N' : 'neutral bar'), t(`${w.id}.N`)); tie(t('IN.E'), t(`${w.id}.E`));
      }
    }
    if (ISOLATORS.includes(d.type) && on) { tie(t('IN.L'), t('OUT.L')); tie(t('IN.N'), t('OUT.N')); }
    if (['switch-1way', 'pull-cord'].includes(d.type) && on) tie(t('COM'), t('L1'));
    if (d.type === 'switch-smart' && on) tie(t('L'), t('OUT'));
    if (d.type === 'switch-2way') tie(t('COM'), t(on ? 'L2' : 'L1'));
    if (d.type === 'switch-intermediate') { tie(t('A1'), t(on ? 'B2' : 'B1')); tie(t('A2'), t(on ? 'B1' : 'B2')); }
  }
  for (const { spec } of Object.values(inst.cables)) for (const { id } of spec.cores) tie(`${spec.id}:0:${id}`, `${spec.id}:1:${id}`);
  for (const [end, t] of Object.entries(inst.landings)) if (t && !without.includes(t)) tie(end, t);
  for (const w of Object.values(inst.wires)) tie(w.from, w.to);
  return (a: string, b: string) => find(a) === find(b);
}

const everyMix = (ids: string[]) => Array.from({ length: 1 << ids.length }, (_, n) => ids.filter((_, i) => (n >> i) & 1));
const earthOf = (d: DeviceSpec) => terminalsOf(d).map(t => `${d.id}.${t.id}`).find(t => t === `${d.id}.E` || t === `${d.id}.IN.E`);

const labelled = (d: DeviceSpec, ids: string[]) => terminalsOf(d).map(t => `${d.id}.${t.id}`).filter(t => ids.includes(t.slice(t.lastIndexOf('.') + 1)));

/** The breakers each device hangs off. */
function fedBy(inst: Installation): Map<string, string> {
  const devices = Object.values(inst.devices).map(d => d.spec);
  const ways = devices.filter(d => d.type === 'consumer-unit').flatMap(d => d.props!.ways!.filter(w => w.kind !== 'spare').map(w => `${d.id}.${w.id}.L`));
  const joined = copper(inst, [], { breakers: false }), other = copper(inst, devices.map(d => d.id), { breakers: false });
  const out = new Map<string, string>();
  for (const d of devices.filter(x => x.type !== 'supply' && x.type !== 'consumer-unit')) {
    const own = terminalsOf(d).map(t => `${d.id}.${t.id}`).filter(t => !t.endsWith('.E'));
    out.set(d.id, ways.filter(w => own.some(t => joined(t, w) || other(t, w))).join('+'));
  }
  return out;
}

/** Wired so it works, and the power goes the wrong way: the rules an electrician would check with everything off. */
function wrongWay(inst: Installation, start: Installation): string | null {
  const devices = Object.values(inst.devices).map(d => d.spec);
  const lights = devices.filter(d => d.type === 'light' || d.type === 'ceiling-rose');
  const boards = devices.filter(d => d.type === 'consumer-unit');
  if (boards.length) {
    const past = devices.filter(d => d.type !== 'supply').flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`)).filter(t => !t.endsWith('.E') && !/\.IN\.[LN]$/.test(t) || devices.some(d => t === `${d.id}.IN.L` && d.type !== 'consumer-unit'));
    const mainOff = copper(inst, [], { main: false }), breakersOff = copper(inst, [], { breakers: false });
    for (const t of past) {
      if (mainOff(t, 'L') || mainOff(t, 'N')) return `${t} still joined to the street with the main switch off`;
      if (breakersOff(t, 'L')) return `${t} live without a breaker`;
    }
    const borrowed = copper(inst, [], { without: devices.filter(d => !['consumer-unit', 'supply', 'met'].includes(d.type)).map(d => `${d.id}.E`) });
    for (const b of boards) if (!borrowed(`${b.id}.IN.E`, 'E')) return `${b.id} has no earth of its own`;
  }
  const [was, now] = [fedBy(start), fedBy(inst)];
  for (const [id, ways] of now) if (ways.includes('+') || (ways && was.get(id) && was.get(id) !== ways)) return `${id} is on ${ways}, not ${was.get(id) || 'just one'}`;
  const apart = [copper(inst, [], { breakers: false, neutrals: false }), copper(inst, devices.filter(d => d.type === 'switch-2way').map(d => d.id), { breakers: false, neutrals: false })];
  const ways = boards.flatMap(d => d.props!.ways!.filter(w => w.kind !== 'spare').map(w => `${d.id}.${w.id}`));
  for (const joined of apart) for (const d of devices.filter(x => x.type !== 'supply' && x.type !== 'consumer-unit')) {
    const on = (ids: string[], pole: string) => ways.filter(w => labelled(d, ids).some(t => joined(t, `${w}.${pole}`))).join('+');
    const [out, home] = [on([d.type === 'ceiling-rose' ? 'SL' : 'L'], 'L'), on(['N'], 'N')];
    if (out && home && out !== home) return `${d.id} goes out on ${out} and home on ${home}`;
  }
  for (const f of inst.faults) if (f.kind === 'core-to-core') {
    const joined = copper(inst), [a, b] = f.cores.map(k => `${f.cable}:0:${k}`);
    if (!joined(a, b) && [a, b].some(x => joined(x, 'L') || joined(x, 'N'))) return `damaged ${f.cable} still in use`;
  }
  const twoWay = devices.filter(d => d.type === 'switch-2way' || d.type === 'switch-intermediate').map(d => d.id);
  const oneWay = devices.filter(d => d.type === 'switch-1way' || d.type === 'pull-cord' || d.type === 'switch-smart').map(d => d.id);
  for (const off of everyMix([...twoWay, ...oneWay])) {
    const joined = copper(inst, off);
    if (joined('L', 'N') || joined('L', 'E')) continue;     // a dead short: bangs, trips, and fails on that
    if (joined('N', 'E')) return 'neutral and earth joined';
    for (const { spec } of Object.values(inst.cables)) for (const k of spec.cores) if (k.colour === 'bare' || k.colour === 'green-yellow') {
      const pole = ['L', 'N'].find(p => joined(`${spec.id}:0:${k.id}`, p));
      if (pole) return `the earth wire in ${spec.id} is on ${pole}`;
    }
    for (const [end, t] of Object.entries(inst.landings)) if (!t && joined(end, 'N')) return `${end} loose on neutral`;
    for (const d of devices.filter(x => x.type !== 'supply' && x.type !== 'consumer-unit')) {
      const [l, n] = [labelled(d, d.type === 'ceiling-rose' ? ['SL'] : ['L']), labelled(d, ['N'])];
      if (!l.length || !n.length) continue;
      const is = (ts: string[], to: string) => ts.some(t => joined(t, to));
      if (is(l, 'N') && is(n, 'L')) return `${d.id} back to front`;
      if ((is(l, 'E') && is(n, 'L')) || (is(n, 'E') && is(l, 'L'))) return `${d.id} goes home on earth`;
      const lit = is(l, 'L') && is(n, 'N');
      if (!lit && lights.includes(d) && (is(l, 'L') || is(n, 'L'))) return `${d.id} is dark but live with [${off}] off`;
      if (!lit && !lights.includes(d) && (is(l, 'L') || is(n, 'L'))) return `${d.id} looks dead but is live`;
    }
  }
  return null;
}

/** What is wrong with it, or null. `isolators` are the [switch, device] pairs that the good answer isolates. */
function danger(inst: Installation, isolators: Array<[string, string]>, start: Installation): string | null {
  const devices = Object.values(inst.devices).map(d => d.spec);
  const landed = Object.values(inst.landings).filter(Boolean) as string[];
  const always = copper(inst, devices.map(d => d.id), { breakers: false });
  for (const d of devices) {
    const e = earthOf(d);
    const used = d.type === 'consumer-unit' || landed.some(t => t.startsWith(`${d.id}.`) && t !== `${d.id}.E`);
    const exempt = d.type === 'supply' || (['appliance', 'light'].includes(d.type) && d.props?.load?.classI === false);
    if (e && used && !exempt && !always(e, 'E')) return `no earth at ${e}`;
  }
  for (const [sw, id] of isolators) for (const others of everyMix(devices.filter(d => d.type === 'switch-2way').map(d => d.id))) {
    const joined = copper(inst, [sw, ...others]);
    for (const pole of ['L', 'N']) for (const s of ['L', 'N', 'E']) if (joined(`${id}.${pole}`, s)) return `${id}.${pole} still on ${s} with ${sw} off`;
  }
  const places = [...devices.map(earthOf), ...Object.keys(inst.landings).filter(k => !inst.landings[k])].filter((x): x is string => !!x);
  for (const off of everyMix(devices.filter(d => SWITCHES.includes(d.type)).map(d => d.id))) {
    const { volts } = engine.solve(powerUp(inst, off));
    const hot = places.find(p => Math.abs(volts[p] ?? 0) > 50);
    if (hot) return `${hot} at ${Math.round(Math.abs(volts[hot]))} V with [${off}] off`;
  }
  return wrongWay(inst, start);
}

function setUp(l: WiringLevel) {
  const start = engine.createInstallation(l);
  const answer = engine.applySolution(l, start);
  const devices = l.devices.map(d => d.id);
  const isolators = l.devices.filter(d => ISOLATORS.includes(d.type)).flatMap(sw => devices
    .filter(id => l.devices.find(d => d.id === id)!.type === 'appliance')
    .filter(id => copper(answer.inst)(`${id}.L`, 'L') && !copper(answer.inst, [sw.id])(`${id}.L`, 'L'))
    .map((id): [string, string] => [sw.id, id]));
  const terminals = l.devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`));
  const free = Object.keys(answer.inst.landings).filter(end => {
    const [cable, n] = end.split(':');
    return !l.cables.find(c => c.id === cable)!.ends[Number(n) as 0 | 1].locked;
  });
  const required = new Set(l.goals.filter(g => !g.optional).map(g => g.id));
  const passes = (inst: Installation) => engine.checkGoals(l, inst, answer.log).every(g => g.pass || !required.has(g.id));
  return { ...answer, start, terminals, free, passes, danger: (inst: Installation, withIsolators = true) => danger(inst, withIsolators ? isolators : [], start) };
}
const moved = (inst: Installation, end: string, to: string | null): Installation => ({ ...inst, landings: { ...inst.landings, [end]: to } });

describe('one wrong wire', () => {
  it.each(byId)('%s: nothing dangerous passes', (_, l) => {
    const { inst, danger, terminals, free, passes } = setUp(l);
    expect(danger(inst)).toBeNull();
    expect(passes(inst)).toBe(true);
    const holes: string[] = [];
    let dangerous = 0;
    for (const end of free) for (const to of [...terminals, null]) {
      if (inst.landings[end] === to) continue;
      const bad = moved(inst, end, to);
      const why = danger(bad);
      if (!why) continue;
      dangerous++;
      if (passes(bad)) holes.push(`${end} on ${to ?? 'nothing'}: ${why}`);
    }
    expect(dangerous).toBeGreaterThan(0);
    expect(holes).toEqual([]);
  }, 60_000);
});

type Move = readonly [end: string, to: string | null];
/** Both conductors of a cable end moved anywhere, any two ends swapped, one core moved at both its ends, and two cores trading jobs end to end. */
function pairs({ free, terminals, inst }: ReturnType<typeof setUp>): Move[][] {
  const out: Move[][] = [];
  const at = (e: string) => inst.landings[e];
  const cableOf = (e: string) => e.slice(0, e.lastIndexOf(':'));
  const far = (e: string) => { const [cable, n, core] = e.split(':'); return `${cable}:${1 - Number(n)}:${core}`; };
  for (let i = 0; i < free.length; i++) for (let k = i + 1; k < free.length; k++) {
    const [a, b] = [free[i], free[k]];
    out.push([[a, at(b)], [b, at(a)]]);
    if (b === far(a)) for (const t of terminals) for (const u of terminals) out.push([[a, t], [b, u]]);
    if (cableOf(a) === cableOf(b) && free.includes(far(a))) out.push([[a, at(b)], [b, at(a)], [far(a), at(far(b))], [far(b), at(far(a))]]);
    if (cableOf(a) === cableOf(b)) for (const t of [...terminals, null]) for (const u of [...terminals, null]) out.push([[a, t], [b, u]]);
  }
  return out.filter(m => m.some(([e, t]) => at(e) !== t));
}

describe('two wrong wires', () => {
  const jobs = byId.filter(([id]) => !LONG || LONG === '1' || LONG.split(',').includes(id));
  it.each(jobs)('%s: nothing dangerous passes', (_, l) => {
    const job = setUp(l), all = pairs(job);
    // A prime step walks the whole list evenly. The long run takes every one.
    const step = LONG ? 1 : [1, 2, 3, 5, 7, 11, 17, 29, 53, 101, 211, 401].find(n => all.length / n <= 400) ?? 401;
    const holes = all.filter((_, i) => i % step === 0).flatMap(moves => {
      const bad = moves.reduce((i, [end, to]) => moved(i, end, to), job.inst);
      const why = job.passes(bad) && job.danger(bad);
      return why ? [`${moves.map(([e, t]) => `${e} on ${t ?? 'nothing'}`).join(', ')}: ${why}`] : [];
    });
    expect(holes).toEqual([]);
  }, 900_000);
});

describe('several wrong wires at once', () => {
  it.each(byId)('%s: inspect misses nothing, and nothing dangerous passes', (_, l) => {
    const { inst, danger, terminals, passes } = setUp(l);
    const ends = Object.keys(inst.landings);
    let seed = 7;
    const pick = <T>(from: T[]) => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return from[Math.floor((seed / 2 ** 31) * from.length)]; };
    for (let k = 0; k < 80; k++) {
      const moves = Array.from({ length: 2 + (k % 3) }, () => [pick(ends), pick([...terminals, null, null])] as const);
      const bad = moves.reduce((i, [end, to]) => moved(i, end, to), inst);
      if (danger(bad, false)) expect(engine.inspect(l, bad), JSON.stringify(moves)).not.toEqual([]);
      if (danger(bad)) expect(passes(bad), JSON.stringify(moves)).toBe(false);
    }
  }, 60_000);
});

describe('an earth core on a live terminal', () => {
  it.each(byId)('%s: goes bang or trips when earth completes the loop, and only then', (_, l) => {
    const { inst, terminals, free } = setUp(l);
    const wrong: string[] = [];
    for (const end of free.filter(e => e.endsWith(':E'))) for (const to of terminals) {
      const bad = moved(inst, end, to);
      const joined = copper(bad);
      if (!joined(to, 'L')) continue;
      const events = engine.solve(powerUp(bad)).events.map(e => e.kind);
      const acted = events.some(k => PROTECTION.includes(k));
      if (acted !== (joined('L', 'E') || joined('L', 'N'))) wrong.push(`${end} on ${to}: ${events.join(', ') || 'quiet'}`);
      if (!acted && !engine.inspect(l, bad).some(i => i.kind !== 'no-earth')) wrong.push(`${end} on ${to}: quiet, and inspect missed it`);
    }
    expect(wrong).toEqual([]);
  }, 60_000);
});
