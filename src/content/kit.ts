/** Shorthand for writing jobs. Data only: no logic the game depends on. */
import type { Action, CoreSpec, Goal, Mood, Line, TerminalRef } from '../shared/types';

/** Twin and earth: brown, blue, bare. */
export const twin: CoreSpec[] = [{ id: 'L', colour: 'brown' }, { id: 'N', colour: 'blue' }, { id: 'E', colour: 'bare' }];
/** Three-core and earth: brown, black, grey, bare. */
export const three: CoreSpec[] = [{ id: 'B', colour: 'brown' }, { id: 'K', colour: 'black' }, { id: 'G', colour: 'grey' }, { id: 'E', colour: 'bare' }];
/** Flex: brown, blue, green and yellow. */
export const flex: CoreSpec[] = [{ id: 'L', colour: 'brown' }, { id: 'N', colour: 'blue' }, { id: 'E', colour: 'green-yellow' }];

/** { L, N, E } landed on one accessory. */
export const on = (device: string, l = 'L', n = 'N', e = 'E'): Record<string, TerminalRef> => ({ L: `${device}.${l}`, N: `${device}.${n}`, E: `${device}.${e}` });
/** { L, N, E } landed on one way of the consumer unit. */
export const way = (id: string, board = 'cu') => on(board, `${id}.L`, `${id}.N`, `${id}.E`);
/** The same landings as solution entries: "feed:1:L" → terminal. */
export const ends = (cable: string, end: 0 | 1, landed: Record<string, TerminalRef>): Record<string, TerminalRef> =>
  Object.fromEntries(Object.entries(landed).map(([core, t]) => [`${cable}:${end}:${core}`, t]));

/**
 * Solution entries that take a core off and leave it off. The engine handles null here;
 * the contract's type does not say so yet, hence the cast.
 */
export const off = (cable: string, end: 0 | 1, cores = ['L', 'N', 'E']): Record<string, TerminalRef> =>
  Object.fromEntries(cores.map(c => [`${cable}:${end}:${c}`, null as unknown as TerminalRef]));

export const say = (who: string, text: string, mood: Mood = 'happy'): Line => ({ who, text, mood });

/** Mo's walk round with the tester. Last on every mains job: the engine says what it found, this hint says why it matters. */
export const inspected = (hint: string): Goal => ({ id: 'inspection', text: 'Safe to leave: Mo’s been round with the tester', kind: 'safe', hint });

/** Prove, three dead tests, prove. `at` is whatever has the L, N and E being tested. */
export const proveDead = (at: string): Action[] => [
  { t: 'prove' },
  ...([['L', 'N'], ['L', 'E'], ['N', 'E']] as const).map(([a, b]): Action => ({ t: 'measure', instrument: 'voltage-indicator', a: `${at}.${a}`, b: `${at}.${b}`, value: 0 })),
  { t: 'prove' },
];
/** Off, lock, then prove it dead. */
export const isolate = (wayId: string, at: string, board = 'cu'): Action[] => [
  { t: 'way', device: board, way: wayId, on: false },
  { t: 'lock', device: board, way: wayId },
  ...proveDead(at),
];
