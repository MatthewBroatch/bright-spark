import { expect, test } from 'vitest';
import type { Action, Csa, DeviceSpec, DeviceType, Fault, Goal, Instrument, WireColour, WiringLevel } from '../../shared/types';
import { terminalsOf } from '../../shared/devices';
import { engine } from '../index';
import { cable, dev, job, load, way } from './kit';

/** Small seeded generator, so a failure can be replayed from its number. */
function rng(seed: number) {
  let s = seed + 1;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const TYPES: DeviceType[] = ['battery', 'bulb-lv', 'switch-lv', 'resistor', 'supply', 'met', 'pipe', 'ceiling-rose', 'light', 'switch-1way', 'switch-2way',
  'switch-intermediate', 'pull-cord', 'plug-13a', 'socket', 'fcu', 'dp-switch', 'cooker-switch', 'connector', 'appliance'];
const SIZES: Csa[] = [0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25];
const TOOLS: Instrument[] = ['voltage-indicator', 'continuity', 'insulation', 'clamp', 'socket-tester', 'proving-unit'];

function randomLevel(seed: number): { level: WiringLevel; log: Action[]; refs: string[]; r: () => number } {
  const r = rng(seed);
  const pick = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  const devices: DeviceSpec[] = [];
  if (r() < 0.85) {
    devices.push(dev('cu', 'consumer-unit', {
      boardRcd: r() < 0.3, ways: [way('W1', pick([6, 16, 32]), pick(['mcb', 'rcbo'])), way('W2', 32, pick(['mcb', 'rcbo', 'spare']), pick(['B', 'C']))],
    }, { on: r() < 0.9, ways: { W1: { on: true }, W2: { on: r() < 0.8, locked: r() < 0.1 } } }));
  }
  const count = 2 + Math.floor(r() * 8);
  for (let i = 0; i < count; i++) {
    const type = pick(TYPES);
    devices.push(dev(`d${i}`, type, {
      load: r() < 0.6 ? load(pick([5, 60, 3000, 9500]), { caseFault: r() < 0.15, classI: r() < 0.7 }) : undefined, metalPlate: r() < 0.3, fuse: pick([3, 5, 13]),
      ze: type === 'supply' ? pick([0.35, 0.8, 21]) : undefined,
    }, { on: r() < 0.8, blown: r() < 0.05 }));
  }
  const terminals = devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`));
  const cables = Array.from({ length: Math.floor(r() * 10) }, (_, i) => {
    const kind = pick(['twin-earth', 'three-core-earth', 'flex'] as const);
    const c = cable(`c${i}`, {}, {}, { csa: pick(SIZES), m: pick([0, 0.5, 5, 40]), kind });
    // Half the time land it sensibly on two accessories, half the time anywhere at all.
    for (const end of c.ends) for (const core of c.cores) if (r() < 0.85) end.landed![core.id] = pick(terminals);
    return c;
  });
  const wires = Array.from({ length: Math.floor(r() * 14) }, () => [pick(terminals), pick(terminals), pick(SIZES)] as [string, string, Csa]);
  const faults: Fault[] = [];
  if (cables.length && r() < 0.4) faults.push({ id: 'f0', kind: 'core-to-core', cable: pick(cables).id, cores: ['L', 'E'], ohms: pick([0, 0.1, 5000, 1e6]) });
  if (cables.length && r() < 0.3) faults.push({ id: 'f1', kind: 'open-core', cable: pick(cables).id, core: pick(['L', 'N', 'E', 'B']) });
  if (r() < 0.3) faults.push({ id: 'f2', kind: 'device', device: pick(devices).id, mode: pick(['open', 'short', 'line-to-earth']) });
  if (r() < 0.3) faults.push({ id: 'f3', kind: 'loose-terminal', terminal: pick(terminals), ohms: pick([0, 5, 1e5]) });

  const d = () => pick(devices).id;
  const c = () => (cables.length ? pick(cables).id : 'none');
  const goals: Goal[] = ([
    { kind: 'truth-table', rows: [{ set: { [d()]: true }, working: [d()] }, { set: { [d()]: false }, dead: [d()] }] },
    { kind: 'works', device: d() }, { kind: 'polarity', device: d() }, { kind: 'switch-in-line', switch: d() }, { kind: 'earthed', device: d() },
    { kind: 'sleeved', coreEnd: `${c()}:0:L`, colour: 'brown' as WireColour }, { kind: 'ring', cables: [c(), c(), c()] }, { kind: 'cable-ok', cable: c() },
    { kind: 'rating-ok', device: 'cu', way: 'W1', circuit: [c()] }, { kind: 'fuse-ok', device: d(), expect: 3 }, { kind: 'no-trip' }, { kind: 'isolated-first' },
    { kind: 'fault-found', fault: 'f0' }, { kind: 'measure', instrument: 'clamp' }, { kind: 'joined', a: pick(terminals), b: pick(terminals) },
  ] as Array<Omit<Goal, 'id' | 'text' | 'hint'>>).map((g, i) => ({ ...g, id: `g${i}`, text: '', hint: '' }) as Goal);
  const level = { ...job(devices, cables, { faults, wires, startsLive: r() < 0.3 }), goals };
  const refs = [...terminals, ...cables.flatMap(x => x.cores.map(k => `${x.id}:1:${k.id}`)), ...cables.map(x => x.id), 'ghost.L'];
  const log: Action[] = [{ t: 'prove' }, { t: 'touch', ref: pick(refs) }, { t: 'lock', device: 'cu', way: 'W1' }, { t: 'power-on' }];
  return { level, log, refs, r };
}

function freeze<T>(x: T): T {
  if (x && typeof x === 'object') { Object.freeze(x); Object.values(x).forEach(freeze); }
  return x;
}
/** Paths of any number that is not finite. */
function badNumbers(x: unknown, path = ''): string[] {
  if (typeof x === 'number') return Number.isFinite(x) ? [] : [path];
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => badNumbers(v, `${path}/${k}`));
  return [];
}

test('600 random boards: no crash, no NaN, always settles, never edits its input', () => {
  for (let seed = 0; seed < 600; seed++) {
    const { level, log, refs, r } = randomLevel(seed);
    const at = `seed ${seed}`;
    const inst = freeze(engine.createInstallation(freeze(level)));
    const s = engine.solve(inst);
    expect(badNumbers(s), at).toEqual([]);
    expect(s.events.length, at).toBeLessThan(60);
    expect(Math.max(0, ...Object.values(s.volts).map(Math.abs)), at).toBeLessThan(300);

    // What has settled stays settled: only lasting conditions may be reported again.
    const again = engine.solve(s.settled);
    const lasting = new Set(['case-live', 'cable-overheat', 'bang']);
    expect(again.events.filter(e => !lasting.has(e.kind)), at).toEqual([]);
    for (const [id, d] of Object.entries(again.devices)) expect(d.volts, `${at} ${id}`).toBeCloseTo(s.devices[id].volts, 3);

    for (const tool of TOOLS) {
      const [a, b] = [refs[Math.floor(r() * refs.length)], refs[Math.floor(r() * refs.length)]];
      const m = engine.measure(inst, tool, a, b);
      expect(badNumbers(m), `${at} ${tool} ${a} ${b}`).toEqual([]);
      expect(m.display, at).not.toMatch(/NaN|Infinity|undefined/);
    }
    expect(typeof engine.isLive(inst, refs[0])).toBe('boolean');
    const goals = engine.checkGoals(level, inst, log);
    expect(goals.every(g => typeof g.pass === 'boolean' && (g.pass || g.hint !== undefined)), at).toBe(true);
    expect(engine.isolation(level, log).steps).toHaveLength(7);
  }
}, 60_000);

test('current in equals current out at every terminal', () => {
  for (let seed = 0; seed < 150; seed++) {
    const { level } = randomLevel(seed);
    const level2 = { ...level, devices: [...level.devices, dev('j', 'connector')], wires: [...(level.wires ?? []).map(w => ({ ...w, to: 'j.C' }))] };
    const s = engine.solve(engine.createInstallation(level2));
    let sum = 0;
    for (const w of level2.wires) if (w.from !== 'j.C') sum += s.coreAmps[w.id];
    expect(Math.abs(sum), `seed ${seed}`).toBeLessThan(1e-3);
  }
});
