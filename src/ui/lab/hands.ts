/** The rules behind Mo's hands-on benches: what counts, what's next, who's lit. No drawing in here. */
import { benchRead } from '../../shared/lab';
import type { BenchSpot, BenchTry, LabStep, WaySpec, WireColour } from '../../shared/types';

export type TestStep = Extract<LabStep, { kind: 'test' }>;
/** Which of the asked-for tries this one is, or -1. In order, only the next one counts. */
export function tryMet(step: Pick<TestStep, 'tries' | 'inOrder'>, done: number[], meter: string, spot: string, light: boolean): number {
  const fits = (t: BenchTry) => t.meter === meter && t.spot === spot && (!t.light || (t.light === 'on') === light);
  if (step.inOrder) { const n = nextTry(step, done); return n >= 0 && fits(step.tries[n]) ? n : -1; }
  return step.tries.findIndex((t, i) => !done.includes(i) && fits(t));
}
export const nextTry = (step: Pick<TestStep, 'tries'>, done: number[]) => step.tries.findIndex((_, i) => !done.includes(i));
const low = (s: string) => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
/** "Tester on Loop, light on" */
export function tryWords(step: TestStep, n: number): string {
  const t = step.tries[n]; if (!t) return ''; const m = step.meters.find(x => x.id === t.meter)?.name ?? t.meter, s = step.spots.find(x => x.id === t.spot)?.name ?? t.spot;
  return `${m} on ${s.startsWith('The ') ? low(s) : s}${t.light && step.lightSwitch ? `, light ${t.light}` : ''}`;
}
/** One of the screws on a ceiling rose. They all share one drawing. */
export const isRose = (s: BenchSpot) => s.art.startsWith('rose-');
export type Pin = 'L' | 'N' | 'E';
/** The two holes a spot is about, if its name says: "L to N", "L to earth", "N to earth". */
export function pinsOf(name: string): [Pin, Pin] | null {
  const pin = (s: string): Pin | null => /^(l|live)$/i.test(s) ? 'L' : /^(n|neutral)$/i.test(s) ? 'N' : /^(e|earth)$/i.test(s) ? 'E' : null, m = name.trim().match(/^(\w+) (?:to|and) (\w+)$/), a = m && pin(m[1]), b = m && pin(m[2]);
  return a && b && a !== b ? [a, b] : null;
}
/** Mo has asked for the bang, so everybody's behind the screen. */
export const behindScreen = (step: Pick<TestStep, 'tries' | 'meters' | 'spots'>) => step.tries.some(t => { const m = step.meters.find(x => x.id === t.meter), s = step.spots.find(x => x.id === t.spot); return !!m && !!s && !!benchRead(m, s, t.light === 'on').bang; });

const RATING: Array<[RegExp, number]> = [[/light|landing/i, 6], [/shower/i, 40], [/cooker|oven|hob|socket|kitchen|ring/i, 32]];
/** A little board for the padlock bench. */
export const benchWays = (names: string[]): WaySpec[] => names.map((label, i) => ({ id: `W${i + 1}`, label, kind: 'mcb', rating: RATING.find(([r]) => r.test(label))?.[1] ?? 16 }));

const COLOURS: WireColour[] = ['green-yellow', 'brown', 'blue', 'black', 'grey', 'bare', 'old-red', 'old-black'];
/** Sleeves go by wire colour, however it's written: "brown", "Brown sleeve", "Green and yellow". Null = nothing to draw. */
export function sleeveColour(tag: string): WireColour | null {
  const t = tag.toLowerCase(); if (/green/.test(t)) return 'green-yellow';
  return COLOURS.find(c => t.includes(c)) ?? null;
}

const SUMS: Array<LabStep['kind']> = ['work-out', 'pick-fuse'], HANDS: Array<LabStep['kind']> = ['fetch', 'test', 'lock-off', 'tag', 'size-up'];
/** The clean-run line on the score, in words that fit what was on this bench. */
export function cleanLine(steps: LabStep[], misses: number): string {
  const has = (l: Array<LabStep['kind']>) => steps.some(s => l.includes(s.kind)), sums = has(SUMS), hands = has(HANDS);
  const what = sums && hands ? 'Everything right first time' : sums ? 'Sums and fuses right first time' : 'Right first time, every time';
  return misses ? `${what} (${misses} went wrong)` : what;
}

/** Hunting a break along a run of joints: lit up to `lo`, dark from `hi`. */
export interface Hunt { lo: number; hi: number; tests: number; /** the last one touched */ at: number | null }
/** The break goes after this joint, and never in the same place twice running. */
export function hide(joints: number, last: number, rand: () => number = Math.random): number {
  const spots = Array.from({ length: joints - 1 }, (_, i) => i + 1).filter(i => i !== last); return spots[Math.min(spots.length - 1, Math.floor(rand() * spots.length))];
}
export const testJoint = (h: Hunt, gap: number, i: number): Hunt => i <= gap ? { ...h, lo: Math.max(h.lo, i), tests: h.tests + 1, at: i } : { ...h, hi: Math.min(h.hi, i), tests: h.tests + 1, at: i };
