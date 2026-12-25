/** Wiring where everything works, and the power comes or goes the wrong way. Snag's U1 to U3 and the family they belong to. */
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { Installation, SafetyIssue, WiringLevel } from '../../shared/types';
import { engine } from '../index';
import { board, cable, dev, job, lne, load, way } from './kit';

type Moves = Record<string, string | null>;
const wiring = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');
const level = (id: string) => wiring.find(l => l.id === id)!;
function answer(id: string, moved: Moves = {}): { inst: Installation; log: ReturnType<typeof engine.applySolution>['log'] } {
  const { inst, log } = engine.applySolution(level(id), engine.createInstallation(level(id)));
  for (const end of Object.keys(moved)) expect(inst.landings, end).toHaveProperty(end);
  return { inst: { ...inst, landings: { ...inst.landings, ...moved } }, log };
}
const inspect = (id: string, moved: Moves) => engine.inspect(level(id), answer(id, moved).inst);
const failing = (id: string, moved: Moves) => {
  const a = answer(id, moved), l = level(id);
  return engine.checkGoals(l, a.inst, a.log).filter(g => !g.pass && !l.goals.find(x => x.id === g.id)!.optional);
};
const lOnly = (l: WiringLevel) => engine.inspect(l, engine.createInstallation(l));
const cuW1 = lne('cu', 'W1.L', 'W1.N', 'W1.E');

type Case = [job: string, what: string, moved: Moves, kind: SafetyIssue['kind'], at: string, says: RegExp];
const cases: Case[] = [
  // U1: the board fed backwards through a breaker, or past it
  ['the-board', 'meter tails on the sockets breaker', { 'tails:1:L': 'cu.W2.L', 'tails:1:N': 'cu.W2.N' }, 'always-live', 'cu.W2.L', /main switch off/],
  ['the-board', 'meter tails on the lights breaker', { 'tails:1:L': 'cu.W1.L', 'tails:1:N': 'cu.W1.N' }, 'always-live', 'cu.W1.L', /main switch off/],
  ['the-board', 'meter tails straight to the socket', { 'tails:1:L': 'sock.L', 'tails:1:N': 'sock.N' }, 'always-live', 'sock.L', /main switch off/],
  ['the-board', 'only the blue tail misses the main switch', { 'tails:1:N': 'cu.W2.N' }, 'always-live', 'cu.W2.N', /main switch/],
  // U2: live and neutral swapped, anywhere on the way
  ['the-board', 'brown and blue swapped at the sockets breaker', { 'power:0:L': 'cu.W2.N', 'power:0:N': 'cu.W2.L' }, 'swapped', 'cu.W2.L', /swapped at the consumer unit.*kettle/],
  ['nail-in-the-wall', 'socket 1 back to front, socket 3 right', { 'c1:1:L': 's1.N', 'c1:1:N': 's1.L', 'spare:0:L': 's1.N', 'spare:0:N': 's1.L' }, 'swapped', 's1.L', /swapped at socket 1/],
  // U3: fed from in front of the main switch, and home down the earth
  ['loop-along', 'the new room fed from the main switch input', { 'loop:0:L': 'cu.IN.L', 'loop:0:N': 'cu.IN.N' }, 'always-live', 'cu.IN.L', /Other Blue Room.*main switch off/],
  ['loop-along', 'and its blue on the earth bar', { 'loop:0:L': 'cu.IN.L', 'loop:0:N': 'cu.IN.E' }, 'earth-return', 'cu.IN.E', /earth/],
  // the lesser ones
  ['the-board', 'main earth on the socket', { 'main:1:E': 'sock.E' }, 'borrowed-earth', 'sock.E', /through the socket/],
  ['switch-on', 'main earth on the rose', { 'main:1:E': 'rose.E' }, 'borrowed-earth', 'rose.E', /through the bar light/],
  ['switch-on', 'the street on the cellar breaker', { 'street:0:L': 'cu.W2.L', 'street:0:N': 'cu.W2.N' }, 'wrong-breaker', 'cu.W3.L', /“Street”/],
  ['switch-on', 'the street off the bar light', { 'street:0:L': 'rose.LOOP', 'street:0:N': 'rose.N' }, 'wrong-breaker', 'cu.W3.L', /“Street”/],
  ['nail-in-the-wall', 'the nailed brown on neutral', { 'c2:0:L': 's1.N' }, 'loose-neutral', 'c2:1:L', /brown/],
  ['nail-in-the-wall', 'the nailed cable across neutral and earth', { 'c2:0:L': 's1.N', 'c2:1:L': 's2.N', 'c2:0:E': 's1.E', 'c2:1:E': 's2.E' }, 'loose-neutral', 's1.N', /damaged cable/],
  // the bare earth wire doing somebody else's job, end to end
  ['one-way', 'the bare wire carries the live down, the brown is the earth', { 'drop:0:E': 'rose.LOOP', 'drop:1:E': 'sw.COM', 'drop:0:L': 'rose.E', 'drop:1:L': 'sw.E' }, 'live-end', 'drop:0:E', /bare earth wire.*live/],
  ['one-way', 'the bare wire brings the switched live back', { 'drop:0:E': 'rose.SL', 'drop:1:E': 'sw.L1', 'drop:0:N': 'rose.E', 'drop:1:N': 'sw.E' }, 'live-end', 'drop:0:E', /bare earth wire.*live/],
  ['one-way', 'the bare wire is the neutral', { 'feed:1:E': 'rose.N', 'feed:0:E': 'cu.W1.N', 'feed:1:N': 'rose.E', 'feed:0:N': 'cu.W1.E' }, 'earth-return', 'feed:1:E', /bare earth wire.*neutral/],
  ['nail-in-the-wall', 'socket 1 with a live and no way home', { 'c1:1:N': 's2.N', 'spare:0:N': 's3.N' }, 'half-fed', 's1.N', /looks dead/],
];

describe('inspect follows the power out and home again', () => {
  it.each(cases)('%s: %s', (id, _, moved, kind, at, says) => {
    const found = inspect(id, moved).filter(i => i.kind === kind);
    expect(found.map(i => i.at), JSON.stringify(inspect(id, moved))).toContain(at);
    expect(found.find(i => i.at === at)!.hint).toMatch(says);
    expect(failing(id, moved).map(g => g.id)).toContain('inspection');
  });
  it('one plain sentence each: who it would hurt, no jargon', () => {
    for (const [id, , moved] of cases) for (const { hint } of inspect(id, moved)) {
      expect(hint).toMatch(/^[A-Z“][^.!?]{30,170}\.$/);
      expect(hint).not.toMatch(/—|\bline\b|polarity|conductor|cpc|undefined|NaN/i);
    }
  });
});

describe('equally good wiring still passes', () => {
  const fine: Array<[string, string, Moves]> = [
    ['the-board', 'main earth on another screw of the same bar', { 'main:1:E': 'cu.W1.E' }],
    ['the-board', 'both circuits’ earths on the bar', { 'lights:0:E': 'cu.IN.E', 'power:0:E': 'cu.W1.E' }],
    ['spur', 'neutrals crossed at the spur: still cut on both sides', { 'spur:1:N': 'fcu.OUT.N', 'tail:0:N': 'fcu.IN.N' }],
    ['one-way', 'feed looped at the switch', { 'feed:1:L': 'sw.COM' }],
    ['nail-in-the-wall', 'the dead brown tied down to earth', { 'c2:0:L': 's1.E' }],
    ['switch-on', 'switch earth taken to the bar', { 'drop:0:E': 'cu.IN.E' }],
  ];
  it.each(fine)('%s: %s', (id, _, moved) => { expect(inspect(id, moved)).toEqual([]); expect(failing(id, moved)).toEqual([]); });
  it('two boards, one feeding the other', () => {
    const l = job([board([way('W1', 40)]), dev('sub', 'consumer-unit', { ways: [way('W1', 16)] }), dev('meter', 'supply'), dev('s', 'socket', { load: load(1000) })], [
      cable('tails', lne('meter'), lne('cu', 'IN.L', 'IN.N', 'IN.E')),
      cable('link', cuW1, lne('sub', 'IN.L', 'IN.N', 'IN.E'), { csa: 6 }), cable('c', lne('sub', 'W1.L', 'W1.N', 'W1.E'), lne('s')),
    ]);
    expect(lOnly(l)).toEqual([]);
  });
});

describe('the safe goal does not repeat a polarity goal', () => {
  it.each<[string, Moves, string]>([
    ['plug-top', { 'flex:0:L': 'plug.N', 'flex:0:N': 'plug.L' }, 'polarity'],
    ['dead-certain', { 'feed:1:L': 'new.N', 'feed:1:N': 'new.L' }, 'polarity'],
    ['the-board', { 'tails:1:L': 'cu.IN.N', 'tails:1:N': 'cu.IN.L' }, 'main'],
    ['shower-power', { 'c1:0:L': 'cu.W1.N', 'c1:0:N': 'cu.W1.L' }, 'polarity'],
  ])('%s', (id, moved, goal) => {
    const bad = failing(id, moved);
    const [first, safe] = [goal, 'inspection'].map(g => bad.find(x => x.id === g)!);
    expect(first.hint).toMatch(/swapped/);
    expect(safe).toBeTruthy();
    expect(safe.hint).not.toMatch(/swapped/);
  });
  it('still says anything else it found', () => {
    const bad = failing('dead-certain', { 'feed:1:L': 'new.N', 'feed:1:N': 'new.L', 'feed:1:E': null });
    expect(bad.find(g => g.id === 'inspection')!.hint).toMatch(/earth/);
  });
});
