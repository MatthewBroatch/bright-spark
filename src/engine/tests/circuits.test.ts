import { describe, expect, test } from 'vitest';
import { sampleLevels } from '../../content/samples';
import { engine } from '../index';
import { board, cable, dev, job, judge, kinds, lne, load, oneWayJob, passes, powerUp, ringJob, run, way } from './kit';

const all = (n: number, v = true) => Array(n).fill(v);

describe('sample jobs', () => {
  for (const level of sampleLevels) {
    test(`${level.id}: untouched passes nothing, the answer passes everything`, () => {
      const start = engine.createInstallation(level);
      expect(engine.checkGoals(level, start, []).filter(r => r.pass)).toEqual([]);
      const { inst, log } = engine.applySolution(level, start);
      expect(engine.checkGoals(level, inst, log).filter(r => !r.pass)).toEqual([]);
      expect(engine.solve(powerUp(inst)).events).toEqual([]);
    });
  }
});

describe('bench', () => {
  const bench = (wires: Array<[string, string]>, volts = 6) => job(
    [dev('bat', 'battery', { volts }), dev('b1', 'bulb-lv', { volts: 6, watts: 3 }), dev('b2', 'bulb-lv', { volts: 6, watts: 3 })], [], { wires });
  const series: Array<[string, string]> = [['bat.+', 'b1.A'], ['b1.B', 'b2.A'], ['b2.B', 'bat.-']];
  const parallel: Array<[string, string]> = [['bat.+', 'b1.A'], ['b1.A', 'b2.A'], ['b1.B', 'b2.B'], ['b2.B', 'bat.-']];

  test('series bulbs share the volts and go dim', () => {
    const { devices } = run(bench(series));
    for (const b of ['b1', 'b2']) {
      expect(devices[b].volts).toBeCloseTo(3, 1);
      expect(devices[b].level).toBeCloseTo(0.25, 1);
      expect(devices[b].working).toBe(false);
    }
  });
  test('parallel bulbs are both full brightness', () => {
    const s = run(bench(parallel));
    expect(s.devices.b1.working && s.devices.b2.working).toBe(true);
    expect(s.devices.b1.level).toBeGreaterThan(0.95);
    expect(s.volts['bat.-']).toBeCloseTo(0, 2);
    expect(s.volts['bat.+']).toBeCloseTo(6, 0);
  });
  test('two bulbs in series on double the volts are both right', () => {
    expect(run(bench(series, 12)).devices.b1.working).toBe(true);
  });
  test('too many volts blows the bulb, once', () => {
    const s = run(bench(parallel, 12));
    expect(kinds(s.events).sort()).toEqual(['bulb-blown', 'bulb-blown']);
    expect(s.settled.devices.b1.state.blown).toBe(true);
    expect(s.devices.b1.level).toBe(0);
  });
  test('a wire straight across the battery sparks and cooks the wire', () => {
    const s = run(bench([['bat.+', 'bat.-']]));
    expect(kinds(s.events)).toEqual(['bang', 'cable-overheat']);
    expect(s.events[0]).toMatchObject({ at: expect.stringMatching(/^bat\./) });
  });
  test('no-trip fails on a shorted battery even with a bulb elsewhere', () => {
    const level = job([dev('bat', 'battery'), dev('b1', 'bulb-lv')], [], { wires: [['bat.+', 'bat.-'], ['bat.+', 'b1.A'], ['b1.B', 'bat.-']], goals: [{ kind: 'no-trip' }] });
    expect(passes(level)).toEqual([false]);
  });
});

describe('one-way light', () => {
  test('correct loop-in passes', () => expect(passes(oneWayJob())).toEqual(all(5)));
  test('the switch cable cores the other way round is just as good', () => {
    expect(passes(oneWayJob({ drop0: { N: 'rose.LOOP', L: 'rose.SL', E: 'rose.E' } }))).toEqual(all(5));
    expect(passes(oneWayJob({ drop1: { L: 'sw.L1', N: 'sw.COM', E: 'sw.E' } }))).toEqual(all(5));
  });
  test('switch in the neutral: works, but the lampholder stays live', () => {
    const level = oneWayJob({ feed1: { L: 'rose.SL', N: 'rose.LOOP', E: 'rose.E' }, drop0: { L: 'rose.N', N: 'rose.LOOP', E: 'rose.E' } });
    const [works, inLine] = passes(level);
    expect([works, inLine]).toEqual([true, false]);
    const off = powerUp(engine.createInstallation(level), ['sw']);
    expect(engine.isLive(off, 'rose.SL')).toBe(true);
    expect(engine.isLive(off, 'rose.N')).toBe(true);
    expect(engine.solve(off).devices.rose.level).toBeLessThan(0.001);
  });
  test('line and neutral swapped at the board end: lamp works, polarity does not', () => {
    const level = oneWayJob({ feed1: { L: 'rose.N', N: 'rose.LOOP', E: 'rose.E' } });
    expect(passes(level).slice(0, 4)).toEqual([true, false, true, false]);
  });
  test('no earth to the switch', () => {
    expect(passes(oneWayJob({ drop1: { L: 'sw.COM', N: 'sw.L1' } }))).toEqual([true, true, false, true, true]);
  });
  test('switch across the supply: fine until you press it, then bang at the switch', () => {
    const level = oneWayJob({ drop0: { L: 'rose.LOOP', N: 'rose.N', E: 'rose.E' } });
    expect(kinds(run(level, ['sw']).events)).toEqual([]);
    const s = run(level);
    expect(kinds(s.events)).toEqual(['bang', 'mcb-trip']);
    expect(s.events[0]).toMatchObject({ at: expect.stringMatching(/^sw\./) });
    expect(s.events[1]).toMatchObject({ way: 'W1', reason: 'short-circuit' });
    expect(s.settled.devices.cu.state.ways.W1).toEqual({ on: false, tripped: true });
    expect(s.volts['rose.LOOP']).toBe(0);
    expect(passes(level)[0]).toBe(false);
  });
  test('line landed on neutral at the rose: bang at the rose, believable current', () => {
    const s = run(oneWayJob({ feed1: { L: 'rose.N', N: 'rose.N', E: 'rose.E' } }));
    const bang = s.events[0];
    expect(bang).toMatchObject({ kind: 'bang', at: 'rose.N' });
    if (bang.kind === 'bang') { expect(bang.amps).toBeGreaterThan(250); expect(bang.amps).toBeLessThan(400); }
  });
  test('line to earth trips too, and the bang is at the rose', () => {
    const s = run(oneWayJob({ feed1: { L: 'rose.E', N: 'rose.N', E: 'rose.E' } }));
    expect(s.events[0]).toMatchObject({ kind: 'bang', at: 'rose.E' });
    expect(s.events[1].kind).toBe('mcb-trip');
  });
  test('neutral and earth crossed at the rose: RCBO trips, plain MCB does not notice', () => {
    const crossed = { feed1: { L: 'rose.LOOP', N: 'rose.E', E: 'rose.N' } };
    expect(kinds(run(oneWayJob(crossed)).events)).toEqual(['rcd-trip']);
    expect(kinds(run(oneWayJob({ ...crossed, kind: 'mcb' })).events)).toEqual([]);
    const [works, , , polarity] = passes(oneWayJob({ ...crossed, kind: 'mcb' }));
    expect([works, polarity]).toEqual([true, false]);
  });
  test('a lamp across line and earth trips an RCBO on 39 mA', () => {
    const s = run(oneWayJob({ feed1: { L: 'rose.LOOP', E: 'rose.N' } }));
    expect(s.events).toEqual([{ kind: 'rcd-trip', device: 'cu', way: 'W1', leakageMa: expect.closeTo(39, 0) }]);
  });
  test('live core on a metal switch plate with no earth makes the plate live', () => {
    const s = run(oneWayJob({ metal: true, drop1: { L: 'sw.E', N: 'sw.L1' } }));
    expect(s.events).toEqual([{ kind: 'case-live', device: 'sw' }]);
    expect(s.devices.sw.caseLive).toBe(true);
  });
  test('two lamps in series glow at a quarter', () => {
    const level = job([board([way('W1', 6)]), dev('a', 'light', { watts: 60 }), dev('b', 'light', { watts: 60 })], [], {
      wires: [['cu.W1.L', 'a.L'], ['a.N', 'b.L'], ['b.N', 'cu.W1.N']],
      goals: [{ kind: 'works', device: 'a' }, { kind: 'polarity', device: 'a' }],
    });
    expect(run(level).devices.a.level).toBeCloseTo(0.25, 2);
    expect(passes(level)).toEqual([false, false]);
  });
});

describe('stairs and long hall', () => {
  const rows = (names: string[], lit: (on: boolean[]) => boolean) => Array.from({ length: 1 << names.length }, (_, bits) => {
    const on = names.map((_, i) => !!((bits >> i) & 1));
    return { set: Object.fromEntries(names.map((n, i) => [n, on[i]])), ...(lit(on) ? { working: ['rose'] } : { dead: ['rose'] }) };
  });
  const base = [board([way('W1', 6, 'rcbo')]), dev('rose', 'ceiling-rose')];
  const feed = cable('feed', lne('cu', 'W1.L', 'W1.N', 'W1.E'), lne('rose', 'LOOP'));
  const drop = cable('drop', { L: 'rose.LOOP', N: 'rose.SL', E: 'rose.E' }, { L: 'a.COM', N: 'b2.C', E: 'a.E' });

  test('two-way with strappers', () => {
    const level = job([...base, dev('a', 'switch-2way'), dev('b', 'switch-2way'), dev('b2', 'connector')], [feed, drop,
      cable('strap', { B: 'b2.C', K: 'a.L1', G: 'a.L2', E: 'a.E' }, { B: 'b.COM', K: 'b.L1', G: 'b.L2', E: 'b.E' }, { kind: 'three-core-earth' })],
      { goals: [
        { kind: 'truth-table', rows: rows(['a', 'b'], ([a, b]) => a === b) },
        { kind: 'switch-in-line', switch: 'a' }, { kind: 'switch-in-line', switch: 'b' },
        { kind: 'works', device: 'rose' }, { kind: 'no-trip' }, { kind: 'polarity', device: 'rose' }, { kind: 'earthed', device: 'b' },
      ] });
    expect(passes(level)).toEqual(all(7));
    // Strappers crossed at one end still give proper two-way control, just the other way up.
    const crossed = structuredClone(level);
    crossed.cables[2].ends[1].landed = { B: 'b.COM', K: 'b.L2', G: 'b.L1', E: 'b.E' };
    expect(passes(crossed)).toEqual(all(7));
  });
  test('COM and a strapper mixed up: only works in some positions', () => {
    const level = job([...base, dev('a', 'switch-2way'), dev('b', 'switch-2way'), dev('b2', 'connector')], [feed, drop,
      cable('strap', { B: 'b2.C', K: 'a.L1', G: 'a.L2', E: 'a.E' }, { B: 'b.L1', K: 'b.COM', G: 'b.L2', E: 'b.E' }, { kind: 'three-core-earth' })],
      { goals: [{ kind: 'truth-table', rows: rows(['a', 'b'], ([a, b]) => a === b) }] });
    expect(passes(level)).toEqual([false]);
  });
  test('intermediate in the middle', () => {
    const level = job([...base, dev('a', 'switch-2way'), dev('m', 'switch-intermediate'), dev('b', 'switch-2way'), dev('b2', 'connector')], [feed, drop,
      cable('s1', { B: 'b2.C', K: 'a.L1', G: 'a.L2', E: 'a.E' }, { K: 'm.A1', G: 'm.A2', E: 'm.E' }, { kind: 'three-core-earth' }),
      cable('s2', { K: 'm.B1', G: 'm.B2', E: 'm.E' }, { B: 'b.COM', K: 'b.L1', G: 'b.L2', E: 'b.E' }, { kind: 'three-core-earth' })],
      { wires: [['b2.C', 'b.COM']], goals: [
        { kind: 'truth-table', rows: rows(['a', 'm', 'b'], ([a, m, b]) => (a === b) !== m) },
        { kind: 'switch-in-line', switch: 'm' }, { kind: 'earthed', device: 'b' },
      ] });
    expect(passes(level)).toEqual(all(3));
  });
});

describe('ring', () => {
  test('good ring passes, and the two ways round share the load', () => {
    const level = ringJob();
    expect(judge(level)).toEqual(['g0', 'g1', 'g2', 'g3'].map(id => ({ id, pass: true })));
    const s = run(level);
    expect(Math.abs(s.coreAmps['r1:L'])).toBeCloseTo(Math.abs(s.coreAmps['r4:L']), 0);
    expect(Math.abs(s.coreAmps['r1:L']) + Math.abs(s.coreAmps['r4:L'])).toBeGreaterThan(23);
  });
  for (const [core, name] of [['L', 'line'], ['N', 'neutral'], ['E', 'earth']]) {
    test(`a broken ${name} still powers the sockets but fails the ring, and says which`, () => {
      const level = ringJob({ faults: [{ id: 'f', kind: 'open-core', cable: 'r3', core }] });
      expect(run(level).devices.s2.working).toBe(true);
      const [ring] = judge(level);
      expect(ring.pass).toBe(false);
      expect(ring.hint).toMatch(new RegExp(`^The ${name} ring is broken.*HINT$`));
    });
  }
  test('a broken ring overheats the long way round when loaded, and the 32 A rating no longer fits', () => {
    const level = ringJob({ loads: [3000, 3000, 1000], faults: [{ id: 'f', kind: 'open-core', cable: 'r1', core: 'L' }] });
    expect(kinds(run(level).events)).toContain('cable-overheat');
    expect(passes(level).slice(0, 3)).toEqual([false, false, false]);
  });
  test('figure of eight is caught', () => {
    // Two small loops that both start at the board: everything reads continuous, but it is not one ring.
    const cu = lne('cu', 'W1.L', 'W1.N', 'W1.E');
    const [ring] = judge(ringJob({ cables: { r2: [lne('s1'), cu], r3: [cu, lne('s3')] }, extra: [], loads: [2000, 0, 2000] }));
    expect(ring).toMatchObject({ pass: false, hint: expect.stringContaining('figure of eight') });
  });
  test('leaving one end off the board is a radial, not a ring', () => {
    const [ring] = judge(ringJob({ cables: { r4: [lne('s3'), {}] } }));
    expect(ring.hint).toContain('The line ring is broken');
  });
  test('swapping line and neutral at one end of the ring is a dead short', () => {
    const level = ringJob({ cables: { r4: [lne('s3'), { L: 'cu.W1.N', N: 'cu.W1.L', E: 'cu.W1.E' }] } });
    expect(kinds(run(level).events)).toEqual(['bang', 'mcb-trip']);
    expect(judge(level)[0].hint).toContain('joined together');
  });
  test('1.5 mm² on 32 A is not a proper ring', () => expect(passes(ringJob({ csa: 1.5 })).slice(0, 3)).toEqual([true, false, false]));
  test('overloading the ring trips the breaker on overload, no bang', () => {
    const s = run(ringJob({ loads: [3000, 3000, 3000] }));
    expect(s.events).toEqual([expect.objectContaining({ kind: 'mcb-trip', reason: 'overload' })]);
  });
  test('two ways bridged by a ring that comes back to the wrong breaker', () => {
    const level = ringJob({ cables: { r4: [lne('s3'), lne('cu', 'W2.L', 'W2.N', 'W2.E')] } });
    level.devices[0].props!.ways!.push(way('W2', 32, 'rcbo'));
    expect(judge(level)[0]).toMatchObject({ pass: false, hint: expect.stringContaining('comes back to another') });
  });
});

describe('spurs, plugs and appliances', () => {
  const spur = (fuse: number, out = { L: 'boiler.L', N: 'boiler.N', E: 'boiler.E' }, watts = 150) => ringJob({
    extraDevices: [dev('fcu', 'fcu', { fuse }), dev('boiler', 'appliance', { load: load(watts) })],
    extra: [cable('sp', lne('s2'), lne('fcu', 'IN.L', 'IN.N'), { csa: 2.5 }), cable('fx', { L: 'fcu.OUT.L', N: 'fcu.OUT.N', E: 'fcu.E' }, out, { csa: 1.5 })],
  });
  const withGoals = (level: ReturnType<typeof spur>) => {
    level.goals.push(...(['sp', 'fx'].map(c => ({ id: c, text: '', hint: '', kind: 'cable-ok', cable: c })) as typeof level.goals),
      { id: 'fuse', text: '', hint: '', kind: 'fuse-ok', device: 'fcu', expect: 3 }, { id: 'w', text: '', hint: '', kind: 'works', device: 'boiler' });
    return level;
  };
  test('3 A spur feeds the boiler; the ring still judges as a ring', () => expect(passes(withGoals(spur(3)))).toEqual(all(8)));
  test('13 A fuse runs it, but is the wrong fuse', () => expect(passes(withGoals(spur(13)))).toEqual([...all(6), false, true]));
  test('the spur switch cuts both poles', () => {
    const inst = powerUp(engine.createInstallation(spur(3)), ['fcu']);
    const s = engine.solve(inst);
    expect(s.devices.boiler.watts).toBe(0);
    expect(engine.measure(inst, 'voltage-indicator', 'boiler.L', 'boiler.E').value).toBe(0);
  });
  test('a 3 A fuse will not carry a 2 kW heater: only the fuse goes', () => {
    const s = run(spur(3, undefined, 2000));
    expect(kinds(s.events)).toEqual(['fuse-blown']);
    expect(s.settled.devices.fcu.state.blown).toBe(true);
    expect(s.devices.s2.working).toBe(true);
  });

  const plug = (l: string, n: string, e: string | null, more: { caseFault?: boolean; watts?: number; fuse?: number; faults?: Parameters<typeof job>[2] } = {}) => job(
    [dev('plug', 'plug-13a', { fuse: more.fuse ?? 3 }), dev('lamp', 'appliance', { load: load(more.watts ?? 60, { caseFault: more.caseFault }) })],
    [cable('flex', { L: `plug.${l}`, N: `plug.${n}`, ...(e ? { E: `plug.${e}` } : {}) }, lne('lamp'), { kind: 'flex', csa: 0.75, m: 2 })],
    { goals: [{ kind: 'works', device: 'lamp' }, { kind: 'polarity', device: 'lamp' }, { kind: 'earthed', device: 'lamp' }, { kind: 'cable-ok', cable: 'flex' }, { kind: 'fuse-ok', device: 'plug', expect: 3 }] });
  test('a plug, wired properly', () => expect(passes(plug('L', 'N', 'E'))).toEqual(all(5)));
  test('a plug with line and neutral swapped', () => expect(passes(plug('N', 'L', 'E'))).toEqual([true, false, true, true, true]));
  test('a 13 A fuse does not protect 0.75 flex', () => expect(passes(plug('L', 'N', 'E', { fuse: 13 }))).toEqual([true, true, true, false, false]));
  test('neutral and earth swapped in a plug trips the house RCD', () => {
    expect(run(plug('L', 'E', 'N')).events).toEqual([expect.objectContaining({ kind: 'rcd-trip', device: 'plug' })]);
  });
  test('live case, good earth: bang and fuse. No earth: silent and deadly', () => {
    expect(kinds(run(plug('L', 'N', 'E', { caseFault: true })).events)).toEqual(['bang', 'fuse-blown']);
    const s = run(plug('L', 'N', null, { caseFault: true }));
    expect(s.events).toEqual([{ kind: 'case-live', device: 'lamp' }]);
    expect(s.devices.lamp.working).toBe(true);
  });
  test('an unplugged plug does nothing', () => expect(run(plug('L', 'N', 'E'), ['plug']).devices.lamp.volts).toBe(0));

  const shower = (rating: number, csa: 4 | 6 | 10, watts = 9500) => job(
    [board([way('W1', rating, 'rcbo')]), dev('pull', 'dp-switch'), dev('shower', 'appliance', { load: load(watts) })],
    [cable('c1', lne('cu', 'W1.L', 'W1.N', 'W1.E'), lne('pull', 'IN.L', 'IN.N'), { csa, m: 12 }), cable('c2', lne('pull', 'OUT.L', 'OUT.N'), lne('shower'), { csa, m: 3 })],
    { goals: [{ kind: 'rating-ok', device: 'cu', way: 'W1', circuit: ['c1', 'c2'] }, { kind: 'cable-ok', cable: 'c1' }, { kind: 'works', device: 'shower' }] });
  test('9.5 kW shower: Ib <= In <= Iz', () => {
    expect(passes(shower(50, 10))).toEqual(all(3));
    expect(passes(shower(45, 10))).toEqual(all(3));
    expect(passes(shower(45, 6))).toEqual(all(3));               // 47 A clipped direct
    expect(passes(shower(50, 6))).toEqual([false, false, true]);  // breaker bigger than the cable
    expect(passes(shower(40, 10))).toEqual([false, false, true]); // 41.3 A on a 40
    expect(passes(shower(32, 10))).toEqual([false, false, false]); // trips
  });
  test('shower on 4 mm² with a 50 A breaker cooks the cable', () => {
    expect(run(shower(50, 4)).events).toContainEqual(expect.objectContaining({ kind: 'cable-overheat', cable: 'c1', capacity: 37 }));
  });
});

describe('the origin', () => {
  const board4 = (wires: Array<[string, string, 25?]>) => job(
    [dev('sup', 'supply'), dev('met', 'met'), dev('pipe', 'pipe', { pipe: 'water' }), board([way('W1', 6), way('W2', 32, 'rcbo')]), dev('lamp', 'light'), dev('s', 'socket')],
    [cable('l', lne('cu', 'W1.L', 'W1.N', 'W1.E'), lne('lamp')), cable('p', lne('cu', 'W2.L', 'W2.N', 'W2.E'), lne('s'), { csa: 4 })],
    { wires, goals: [
      { kind: 'works', device: 'cu' }, { kind: 'works', device: 's' }, { kind: 'polarity', device: 'cu' },
      { kind: 'earthed', device: 'pipe', maxOhms: 0.05 }, { kind: 'joined', a: 'pipe.E', b: 'met.E' }, { kind: 'no-trip' }, { kind: 'earthed', device: 's' },
    ] });
  const good: Array<[string, string, 25?]> = [['sup.L', 'cu.IN.L', 25], ['sup.N', 'cu.IN.N', 25], ['sup.E', 'met.E', 25], ['met.E', 'cu.IN.E', 25], ['met.E', 'pipe.E', 25]];
  test('wired up properly', () => expect(passes(board4(good))).toEqual(all(7)));
  test('nothing passes until the player wires it', () => expect(passes(board4([]))).toEqual(all(7, false)));
  test('a pipe bonded to nothing is not earthed', () => {
    expect(passes(board4(good.slice(0, 4)))).toEqual([true, true, true, false, false, true, true]);
  });
  test('tails crossed: it all works, wrongly', () => {
    expect(passes(board4([['sup.N', 'cu.IN.L', 25], ['sup.L', 'cu.IN.N', 25], ...good.slice(2)])).slice(0, 3)).toEqual([true, true, false]);
  });
  test('main fuse goes only when nothing downstream can clear it', () => {
    const s = run(board4([...good, ['cu.IN.L', 'cu.IN.N', 25]]));
    expect(kinds(s.events)).toEqual(['bang', 'main-fuse-blown']);
    expect(s.volts['cu.IN.L']).toBe(0);
    expect(kinds(run(board4([...good, ['lamp.L', 'lamp.N', 25]])).events)).toEqual(['bang', 'mcb-trip']);
  });
  test('main switch off: board dead, incoming line still live', () => {
    const inst = powerUp(engine.createInstallation(board4(good)), ['cu']);
    expect(engine.isLive(inst, 'cu.IN.L')).toBe(true);
    expect(engine.isLive(inst, 'cu.W1.L')).toBe(false);
  });
  test('an MCB leaves its neutral connected but cuts the line', () => {
    const s = run(board4(good), ['cu.W1']);
    expect(s.devices.lamp.working).toBe(false);
    expect(s.devices.s.working).toBe(true);
  });
  test('one RCD for the whole board takes everything out', () => {
    const level = job([board([way('W1', 6), way('W2', 32)], { boardRcd: true }), dev('lamp', 'light'), dev('s', 'socket', { load: load(500) })],
      [cable('l', lne('cu', 'W1.L', 'W1.N', 'W1.E'), lne('lamp')), cable('p', lne('cu', 'W2.L', 'W2.N', 'W2.E'), { L: 's.L', N: 's.E', E: 's.N' })]);
    const s = run(level);
    expect(s.events).toEqual([expect.objectContaining({ kind: 'rcd-trip', device: 'cu' })]);
    expect(s.events[0]).not.toHaveProperty('way');
    expect(s.devices.lamp.working).toBe(false);
  });
  test('locked-off ways stay off; a reset way loses its tripped flag', () => {
    const inst = powerUp(engine.createInstallation(board4(good)));
    inst.devices.cu.state.ways.W1 = { on: true, locked: true };
    inst.devices.cu.state.ways.W2 = { on: true, tripped: true };
    const s = engine.solve(inst);
    expect(s.devices.lamp.working).toBe(false);
    expect(s.settled.devices.cu.state.ways.W1.on).toBe(false);
    expect(s.settled.devices.cu.state.ways.W2.tripped).toBeUndefined();
  });
  test('borrowed neutral trips the RCBO', () => {
    const level = job([board([way('W1', 6, 'rcbo'), way('W2', 6, 'rcbo')]), dev('lamp', 'light', { watts: 60 })],
      [cable('l', lne('cu', 'W1.L', 'W2.N', 'W1.E'), lne('lamp'))]);
    expect(kinds(run(level).events)).toContain('rcd-trip');
  });
});
