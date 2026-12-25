import { describe, expect, test } from 'vitest';
import type { CallOut, Installation, Instrument, TerminalRef } from '../../shared/types';
import { callouts as real } from '../../content/callouts';
import { SWITCH_TYPES, terminalsOf } from '../../shared/devices';
import { callouts, differs, follow, see } from '../callouts';
import { checkCallOut, deadLog } from '../check-callout';
import { engine } from '../index';
import { boiler, cases, kettle, landing, ring } from './cases';

declare const process: { env: Record<string, string | undefined> };
const all = [...cases, ...real.cases];
const start = (call: CallOut, id: string) => engine.createInstallation(callouts.level(call, id));
const ids = (call: CallOut) => call.causes.map(c => c.id);
/** Small repeatable dice. */
const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

describe('every call-out is fair', () => {
  test.each(cases.map(c => [c.id, c] as const))('%s', (_, call) => expect(checkCallOut(call)).toEqual([]));
});

// ── The player's hands, as the board works them. Not the engine's own idea of "supposing". ──
type Move = { t: 'flip'; id: string } | { t: 'way'; id: string; way: string } | { t: 'main'; id: string } | { t: 'off'; end: string } | { t: 'back'; end: string };
function play(inst: Installation, moves: Move[], home: Installation): Installation {
  let now = engine.solve(inst).settled;
  for (const m of moves) {
    now = structuredClone(now);
    if (m.t === 'flip' || m.t === 'main') now.devices[m.id].state.on = !now.devices[m.id].state.on;
    else if (m.t === 'way') { const w = now.devices[m.id].state.ways[m.way]; now.devices[m.id].state.ways[m.way] = { on: !w.on && !w.tripped }; }
    else now.landings[m.end] = m.t === 'off' ? null : home.landings[m.end];
    now = engine.solve(now).settled;
  }
  return now;
}
/**
 * Where a breaker sits is there to be seen, so the other job has to have its breakers where this one does. One that is
 * down and won't stay up was put back up there too, to see if it held.
 */
function asSeen(there: Installation, here: Installation): Installation {
  const next = structuredClone(there), up = structuredClone(here);
  for (const d of Object.values(up.devices)) for (const [w, s] of Object.entries(d.state.ways)) if (s.tripped) d.state.ways[w] = { on: true };
  const again = engine.solve(up).settled;
  const holds = Object.values(here.devices).some(d => Object.entries(d.state.ways).some(([w, s]) => !!s.tripped !== !!again.devices[d.spec.id].state.ways[w].tripped));
  for (const [id, d] of Object.entries(next.devices)) d.state.ways = structuredClone((holds ? here : up).devices[id].state.ways);
  return next;
}
function randomMoves(call: CallOut, roll: () => number, n: number, wires: boolean): Move[] {
  const pick = <T,>(xs: T[]) => xs[Math.floor(roll() * xs.length)];
  const switches = call.circuit.devices.filter(d => SWITCH_TYPES.includes(d.type)).map(d => d.id);
  const ends = call.circuit.cables.flatMap(c => [0, 1].flatMap(e => (c.ends[e].locked ? [] : c.cores.map(k => `${c.id}:${e}:${k.id}`))));
  const board = call.circuit.devices.find(d => d.type === 'consumer-unit')!, ways = board.props!.ways!.filter(w => w.kind !== 'spare');
  return Array.from({ length: n }, (): Move => {
    const r = roll();
    if (wires && r < 0.35) return { t: 'off', end: pick(ends) };
    if (wires && r < 0.45) return { t: 'back', end: pick(ends) };
    if (r < 0.75 && switches.length) return { t: 'flip', id: pick(switches) };
    return r < 0.92 ? { t: 'way', id: board.id, way: pick(ways).id } : { t: 'main', id: board.id };
  });
}

/**
 * The property that matters: clearing somebody must be true. Play the same moves on the job where the cleared suspect
 * really did it, and the same test must read differently there.
 */
describe('nobody is cleared who could have done it', () => {
  test.each(all.map(c => [c.id, c] as const))('%s', (_, call) => {
    const roll = dice(7), rounds = process.env.FUZZ ? 1500 : 60;
    const points = call.circuit.devices.flatMap(d => terminalsOf(d).map(t => `${d.id}.${t.id}`));
    const wrong: string[] = [];
    let cleared = 0;
    for (let i = 0; i < rounds; i++) {
      const guilty = ids(call)[Math.floor(roll() * call.causes.length)];
      const fallen = start(call, guilty).landings;
      const moves = randomMoves(call, roll, Math.floor(roll() * 6), i % 2 === 1).filter(m => m.t !== 'off' || fallen[m.end]);
      const now = play(start(call, guilty), moves, start(call, guilty));
      const worlds = new Map(ids(call).map(id => [id, asSeen(play(start(call, id), moves, start(call, id)), now)]));
      const loose = Object.keys(now.landings).filter(e => !now.landings[e]);
      for (let k = 0; k < 6; k++) {
        const instrument = (['voltage-indicator', 'continuity', 'insulation', 'clamp'] as Instrument[])[Math.floor(roll() * 4)];
        const [a, b] = [0, 1].map(() => { const p = [...points, ...loose]; return p[Math.floor(roll() * p.length)]; }) as [TerminalRef, TerminalRef];
        if (a === b) continue;
        const out = callouts.clearedByTest(call, now, instrument, a, b);
        const got = engine.measure(now, instrument, a, b);
        cleared += out.length;
        for (const id of out) {
          const there = engine.measure(worlds.get(id)!, instrument, a, b);
          const other = instrument === 'voltage-indicator' && there.value === null ? { says: 'dark', size: 0 } : see(instrument, there);
          if (id === guilty || !differs(instrument, see(instrument, got), other)) wrong.push(`${guilty} cleared ${id}: ${instrument} ${a} ${b} reads ${got.display}, and ${there.display} there. ${JSON.stringify(moves)}`);
        }
      }
      for (const id of callouts.clearedByLooking(call, now)) {
        const seen = (inst: Installation) => { const s = engine.solve(inst); return JSON.stringify([Object.entries(s.devices).filter(([d]) => inst.devices[d].spec.props?.load || ['light', 'ceiling-rose'].includes(inst.devices[d].spec.type)).map(([, r]) => r.level > 0.35), Object.values(s.settled.devices).map(d => Object.values(d.state.ways).map(w => !!w.tripped))]); };
        if (id === guilty || seen(now) === seen(worlds.get(id)!)) wrong.push(`${guilty} cleared ${id} by looking. ${JSON.stringify(moves)}`);
        cleared++;
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]);
    expect(cleared).toBeGreaterThan(rounds / 2);
  }, 600_000);
});

/** However the player has left things, taking every hint still gets there. */
describe('hints solve it from any mess', () => {
  test.each(all.map(c => [c.id, c] as const))('%s', (_, call) => {
    const roll = dice(11), rounds = process.env.FUZZ ? 300 : 12;
    const stuck: string[] = [];
    for (let i = 0; i < rounds; i++) {
      const guilty = ids(call)[i % call.causes.length];
      const moves = randomMoves(call, roll, 1 + Math.floor(roll() * 6), i % 3 > 0);
      let inst = play(start(call, guilty), moves, start(call, guilty)), left = ids(call);
      if (i % 4 === 3) left = left.filter(id => id !== guilty);                     // crossed off the wrong one
      const clues: string[] = [];
      for (let n = 0; n < 12; n++) {
        const clue = callouts.nextTest(call, inst, left);
        if (!clue) break;
        clues.push(JSON.stringify(clue));
        inst = follow(call, inst, clue);
        const out = [...callouts.clearedByTest(call, inst, clue.instrument, clue.a, clue.b), ...callouts.clearedByLooking(call, inst)];
        if (!out.some(id => left.includes(id))) { clues.push('told us nothing'); break; }
        left = left.filter(id => !out.includes(id));
      }
      if (left.some(id => id !== guilty) || (i % 4 !== 3 && !left.includes(guilty))) stuck.push(`${guilty}, left ${left}: ${JSON.stringify(moves)} ${clues.join(' ')}`);
    }
    expect(stuck.slice(0, 3)).toEqual([]);
  }, 600_000);
});

describe('mending', () => {
  test('a sound part changes nothing', () => {
    for (const call of all) for (const c of call.causes) for (const other of ids(call)) {
      if (other !== c.id) expect(callouts.mend(call, start(call, c.id), other)).toEqual(start(call, c.id));
    }
  });
  test('leaves the player’s other work alone', () => {
    const inst = start(ring, 'gap-2');
    Object.assign(inst.landings, { 'r1:1:N': null, 'r4:0:L': 's3.N' });
    const next = callouts.mend(ring, inst, 'gap-2');
    expect(next.faults).toEqual([]);
    expect(next.landings).toEqual(inst.landings);
  });
  test('a wire found in the wrong place goes home, wherever the player has put it since', () => {
    const inst = start(landing, 'strapper');
    inst.landings['strap:1:K'] = 'top.E';
    expect(callouts.mend(landing, inst, 'strapper').landings['strap:1:K']).toBe('top.L2');
  });
  test('the fuse a shorted boiler took with it comes with the new boiler', () => {
    const inst = engine.solve(start(boiler, 'shorted')).settled;
    expect(inst.devices.spur.state.blown).toBe(true);
    const mended = callouts.mend(boiler, inst, 'shorted');
    expect(engine.solve(mended).devices.boiler.working).toBe(true);
    // Only the fuse changed: it goes again.
    expect(engine.solve(callouts.mend(boiler, inst, 'fuse')).events.map(e => e.kind)).toContain('fuse-blown');
  });
});

describe('goals', () => {
  const judge = (call: CallOut, guilty: string, inst: Installation, log = deadLog(call, guilty, guilty)!) =>
    engine.checkGoals(callouts.level(call, guilty), inst, log).filter(r => !r.pass).map(r => r.id);

  test('the wrong part first costs only the optional goal', () => {
    const log = [...deadLog(boiler, 'neutral', 'fuse')!.filter(a => a.t !== 'power-on'), { t: 'accuse', fault: 'neutral' } as const];
    expect(judge(boiler, 'neutral', callouts.mend(boiler, start(boiler, 'neutral'), 'neutral'), log)).toEqual(['no-waste']);
    expect(judge(boiler, 'neutral', callouts.mend(boiler, start(boiler, 'neutral'), 'neutral'))).toEqual([]);
  });
  test('putting a fallen wire back by hand is a proper mend, and wastes nothing', () => {
    const inst = start(boiler, 'fallen');
    inst.landings['b:1:L'] = 'boiler.L';
    const log = deadLog(boiler, 'fallen', 'fallen')!.map(a => (a.t === 'accuse' ? { t: 'touch' as const, ref: 'b:1:L' } : a));
    expect(judge(boiler, 'fallen', inst, log)).toEqual([]);
  });
  test('using a spare core to get round a broken one works, is safe, and still isn’t mended', () => {
    const inst = start(landing, 'snapped');
    Object.assign(inst.landings, { 'strap:0:B': null, 'strap:1:B': null, 'strap:0:G': 'bottom.L1', 'strap:1:G': 'top.L1' });
    expect(judge(landing, 'snapped', inst)).toEqual(['mended']);
  });
  test('swapping a part on a live circuit is a slip', () => {
    const log = deadLog(kettle, 'kettle', 'kettle')!;
    const lvl = callouts.level(kettle, 'kettle'), inst = callouts.mend(kettle, start(kettle, 'kettle'), 'kettle');
    const late = engine.checkGoals(lvl, inst, [{ t: 'accuse', fault: 'kettle' }, ...log]);
    expect(late.find(r => r.id === 'isolated')).toMatchObject({ pass: true, late: true });
    expect(judge(kettle, 'kettle', inst, [{ t: 'accuse', fault: 'kettle' }])).toEqual(['isolated']);
  });
});

test('a readable first question for a boiler that won’t start', () => {
  expect(callouts.nextTest(boiler, start(boiler, 'fuse'), ['fuse', 'dead'])).toMatchObject({ a: expect.stringMatching(/^(spur|boiler)\./) });
  expect(callouts.nextTest(boiler, start(boiler, 'fuse'), ['fuse'])).toBeNull();
  expect(callouts.nextTest(boiler, callouts.mend(boiler, start(boiler, 'fuse'), 'fuse'), ids(boiler))).toBeNull();
});
test('two nails on one ring need wires off, and the clue says which', () => {
  const clue = callouts.nextTest(ring, start(ring, 'nail-2'), ['nail-2', 'nail-3'])!;
  expect(clue.power).toBe('off');
  expect(Object.values(clue.land!)).toContain(null);
});
test('a copy that has lost its note of who did it still works', () => {
  for (const call of all) for (const c of call.causes) {
    const { culprit, ...rest } = start(call, c.id);
    expect(culprit).toBe(c.id);
    expect(callouts.clearedByLooking(call, rest)).toEqual(callouts.clearedByLooking(call, start(call, c.id)));
  }
});
test('nothing given is ever changed', () => {
  for (const call of cases) for (const c of call.causes) {
    const inst = start(call, c.id), [one, two] = [structuredClone(inst), structuredClone(call)];
    callouts.nextTest(call, inst, ids(call)); callouts.clearedByLooking(call, inst); callouts.mend(call, inst, c.id); callouts.par(call, c.id);
    expect(inst).toEqual(one);
    expect(call).toEqual(two);
  }
});
