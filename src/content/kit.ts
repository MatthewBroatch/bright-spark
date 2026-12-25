/** Shorthand for writing jobs. Data only: no logic the game depends on. */
import type { Action, CoreSpec, Goal, Mood, Line, TerminalRef, WiringLevel } from '../shared/types';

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

/** Prove, three dead tests, prove. `at` is whatever has the L, N and E being tested. `live` is the live screw, if it isn't called L. */
export const proveDead = (at: string, live = 'L'): Action[] => [
  { t: 'prove' },
  ...[[live, 'N'], [live, 'E'], ['N', 'E']].map(([a, b]): Action => ({ t: 'measure', instrument: 'voltage-indicator', a: `${at}.${a}`, b: `${at}.${b}`, value: 0 })),
  { t: 'prove' },
];
/** Off, lock, then prove it dead. */
export const isolate = (wayId: string, at: string, board = 'cu', live = 'L'): Action[] => [
  { t: 'way', device: board, way: wayId, on: false },
  { t: 'lock', device: board, way: wayId },
  ...proveDead(at, live),
];

type Coach = NonNullable<WiringLevel['coach']>[number];
/**
 * The testing half of safe isolation, one line for each step of the checklist. Each points at where the moving
 * probe goes next. A dark reading from before the padlock went on doesn't count, so the first says to test afresh.
 */
export const deadCoach = (at: string, live = 'L'): Coach[] => {
  const l = live === 'LOOP' ? 'Loop' : 'L';
  return [
    { text: `Now prove it’s dead. One probe on ${l}, one on N: no lights. Probes already there? Lift one off and put it back, so it’s a fresh test.`, point: `${at}.${live}`, until: { isolation: 'dead-ln' } },
    { text: `Dark. Leave one probe on ${l} and move the other to earth, the upside-down tree. With a broken neutral, ${l} to N can look dead when it isn’t.`, point: `${at}.E`, until: { isolation: 'dead-le' } },
    { text: 'One pair left: N to earth. A neutral ought to be harmless, but if somebody’s wired it wrong it can still bite.', point: `${at}.N`, until: { isolation: 'dead-ne' } },
    { text: 'All dark. Press Prove it once more. If the tester died halfway through, it would say “dead” to everything, and you’d believe it. That’s why we prove it twice.', until: { isolation: 'prove-after' } },
  ];
};
