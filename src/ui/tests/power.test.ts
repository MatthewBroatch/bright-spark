import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { CARRIES, sizeUp } from '../../shared/lab';
import type { LabLevel, LabStep } from '../../shared/types';
import { heatOf, lengths, loadAmps, nextSplash, overloads, plainName, READS, repeated, runsHome, shove, sizedWords, splashOn, warmTo, WATER } from '../lab/power';
import { ringPlan } from '../lab/ring';
import { ZONES, itemArtNames } from '../scenes/zones';

type Of<K extends LabStep['kind']> = Extract<LabStep, { kind: K }>;
const steps = content.levels.filter((l): l is LabLevel => l.kind === 'lab').flatMap(l => l.steps), all = <K extends LabStep['kind']>(k: K) => steps.filter((s): s is Of<K> => s.kind === k);

describe('the big breaker', () => {
  it('will not hold from tripped until it has been right down', () => {
    expect(shove('tripped', 'up')).toBe('wont-hold');
    expect(shove(shove('tripped', 'down') as 'off', 'up')).toBe('on');
    expect(shove('on', 'down')).toBe('off');
  });
  it('reads differently in all three states, without colour', () => { expect(new Set(Object.values(READS).map(r => r.lever)).size).toBe(3); });
  it('always trips on the extra load, and never on the first', () => {
    expect(all('breaker').length).toBeGreaterThan(0);
    for (const s of all('breaker')) { expect(overloads(s)).toBe(true); expect(overloads({ ...s, extra: { ...s.extra, watts: 0 } })).toBe(false); }
  });
});

describe('the ring', () => {
  it('cooks one way, cools when it comes home, and cooks again with a gap by the board', () => {
    expect(all('ring').map(s => s.goal).sort()).toEqual(['bring-home', 'gap', 'one-way']);
    for (const s of all('ring')) {
      const n = s.sockets.length, on = s.loads.map(() => true), carry = CARRIES[s.csa]!, top = (g: number | null) => Math.max(...lengths(s.loads, on, g));
      expect(heatOf(top(n), s.csa)).toBeGreaterThan(0.4); expect(top(n)).toBeLessThan(s.breaker);
      expect(top(null)).toBeLessThan(carry); expect(heatOf(top(null), s.csa)).toBe(0);
      expect(heatOf(top(0), s.csa)).toBeGreaterThan(0.4);
      for (let g = 0; g <= n; g++) expect(lengths(s.loads, on, g)[g]).toBe(0);
    }
  });
  it('shows current leaving the board both ways round a whole ring', () => {
    const s = all('ring')[0], on = s.loads.map(() => true), l = loadAmps(s.loads, on), way = runsHome(lengths(s.loads, on, null), l, null);
    expect(way[0]).toBe(false); expect(way.at(-1)).toBe(true);
    // every socket is fed: what comes in less what goes on is what it takes
    const a = lengths(s.loads, on, null).map((x, i) => (way[i] ? -x : x)); l.forEach((x, i) => expect(a[i] - a[i + 1]).toBeCloseTo(x, 5));
    expect(runsHome(lengths(s.loads, on, 1), l, 1)).toEqual([false, false, true, true]);
  });
  it('warms towards the heat it should have, and cools again', () => { let h = 0; for (let i = 0; i < 60; i++) h = warmTo(h, 0.8, 0.1); expect(h).toBeCloseTo(0.8, 1); for (let i = 0; i < 60; i++) h = warmTo(h, 0, 0.1); expect(h).toBeLessThan(0.05); });
  it('keeps every number on the page and off its neighbours', () => {
    for (const tall of [true, false]) { const p = ringPlan(3, tall); expect(p.chips).toHaveLength(4); for (const c of p.chips) { expect(c.x).toBeGreaterThan(30); expect(c.x).toBeLessThan(p.W - 30); } for (const [i, a] of p.chips.entries()) for (const b of p.chips.slice(i + 1)) expect(Math.abs(a.x - b.x) > 58 || Math.abs(a.y - b.y) > 32).toBe(true); }
  });
});

describe('sizing up', () => {
  it('has a right answer every time, and something to say about each wrong one', () => {
    expect(all('size-up').length).toBeGreaterThan(0);
    for (const s of all('size-up')) { const every = s.breakers.flatMap(b => s.cables.map(c => ({ b, c, ...sizedWords(s.load.watts, b, c) }))); expect(every.some(e => e.is === 'right')).toBe(true); for (const e of every) { expect(e.is).toBe(sizeUp(s.load.watts, e.b, e.c)); expect(!!e.say).toBe(e.is !== 'right'); expect(e.say).not.toMatch(/—|undefined|NaN/); } }
  });
  it('never claims a breaker a hair too small would trip at once', () => { expect(sizedWords(10500, 45, 10).say).not.toMatch(/never hold/); expect(sizedWords(10500, 40, 10).say).toMatch(/never hold/); });
  it('lets you make each mistake once for nothing', () => { expect(repeated([], 25, 1.5)).toBe(false); expect(repeated(['25/1.5'], 25, 1.5)).toBe(true); expect(repeated(['25/1.5'], 25, 2.5)).toBe(false); });
});

describe('water', () => {
  it('has a button, a drawing and a line for everything Mo asks for', () => {
    expect(all('splash').length).toBeGreaterThan(0);
    for (const s of all('splash')) { for (const f of s.fittings) expect(itemArtNames).toContain(f.art); const done: number[] = []; for (const [i, t] of s.tries.entries()) { expect(WATER[t.water]).toBeTruthy(); expect(nextSplash(s, done)).toBe(i); const r = splashOn(s, t.fitting, t.water); expect(r.try).toBe(i); expect(r.say).toBe(t.say); expect(r.dry).toBe(!/^Bang/.test(t.say)); done.push(i); } expect(nextSplash(s, done)).toBe(-1); }
  });
  it('drops the number from a name that has one', () => { expect(plainName('Sealed light, IP65')).toBe('Sealed light'); expect(plainName('Ordinary light')).toBe('Ordinary light'); });
  it('has a place in the bathroom for every zone', () => { expect(all('zones').length).toBeGreaterThan(0); for (const s of all('zones')) for (const p of s.places) expect(ZONES['bathroom-zones'][p.slot]).toBeTruthy(); });
});
