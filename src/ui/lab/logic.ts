/** Everything on Mo's bench that can be worked out without drawing it. */
import { MAINS, ampsFrom, ampsThrough, fuseHolds, wattsFrom } from '../../shared/lab';
import type { LabRange, LoadSpec } from '../../shared/types';

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** A friendly number for the end of a meter's scale. */
export function niceMax(v: number): number {
  if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v));
  return Number(([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find(m => m * p >= v * 0.999)! * p).toPrecision(3));
}
/** 2800 → 2,800; 12.17 → 12.2; 0.174 → 0.17 */
export function tidy(n: number): string {
  const a = Math.abs(n), d = a >= 100 || a === 0 ? 0 : a >= 1 ? 1 : 2;
  return n.toLocaleString('en-GB', { maximumFractionDigits: d });
}
export const readings = (volts: number, ohms: number) => { const amps = ampsThrough(volts, ohms); return { volts, amps, watts: wattsFrom(volts, amps) }; };
export function dialMax(volts: LabRange, ohms: LabRange) { const top = readings(volts.max, ohms.min); return { volts: niceMax(top.volts), amps: niceMax(top.amps), watts: niceMax(top.watts) }; }
export function snap(v: number, r: LabRange): number { const s = r.step ?? (r.max - r.min) / 100; return clamp(Number((r.min + Math.round((v - r.min) / s) * s).toFixed(4)), r.min, r.max); }

// ── the sum
export type Verdict = { ok: boolean; say: string };
export function judgeAmps(load: LoadSpec, answer: number, tolerance: number): Verdict {
  const right = ampsFrom(load.watts, MAINS), near = (x: number) => Math.abs(answer - x) <= Math.max(tolerance, x * 0.02);
  if (Math.abs(answer - right) <= tolerance + 1e-6) return { ok: true, say: '' };
  if (near(load.watts * MAINS)) return { ok: false, say: 'You’ve multiplied. That’d light the whole county. Share the watts out between the volts.' };
  if (Math.abs(answer - MAINS / load.watts) <= Math.max(0.01, MAINS / load.watts * 0.03)) return { ok: false, say: 'Right numbers, wrong way up. Watts go in first.' };
  if (answer === load.watts || answer === MAINS) return { ok: false, say: 'That’s straight off the plate. It’s two numbers and one sum.' };
  return { ok: false, say: answer > right ? 'Too many amps. Have another look at the plate and do the sum again.' : 'Not enough amps. Have another look at the plate and do the sum again.' };
}

// ── a plain calculator: no brackets, works left to right
export interface Calc { expr: string; done: boolean }
export const CALC0: Calc = { expr: '', done: false };
const OPS = '÷×';
export function work(expr: string): number | null {
  const bits = expr.split(/([÷×])/).filter(Boolean); if (!bits.length || OPS.includes(bits[0])) return null;
  if (OPS.includes(bits[bits.length - 1])) bits.pop();
  let v = Number(bits[0]); for (let i = 1; i + 1 < bits.length; i += 2) { const n = Number(bits[i + 1]); v = bits[i] === '÷' ? (n ? v / n : NaN) : v * n; }
  return Number.isFinite(v) ? v : null;
}
const plain = (v: number) => String(Number(v.toFixed(v < 1 ? 3 : 2)));
export function press(c: Calc, key: string): Calc {
  if (key === 'C') return CALC0;
  if (key === '<') return c.done ? CALC0 : { expr: c.expr.slice(0, -1), done: false };
  if (key === '=') { const v = work(c.expr); return v === null ? c : { expr: plain(v), done: true }; }
  if (OPS.includes(key)) { if (!c.expr) return c; return { expr: OPS.includes(c.expr.slice(-1)) ? c.expr.slice(0, -1) + key : c.expr + key, done: false }; }
  const base = c.done ? '' : c.expr, cur = base.split(/[÷×]/).pop()!;
  if (key === '.' && cur.includes('.')) return c;
  if (cur.length + key.length > 7) return c;
  if (key === '.' && !cur) return { expr: `${base}0.`, done: false };
  return { expr: (cur === '0' && key !== '.' ? base.slice(0, -1) : base) + key, done: false };
}
/** Tapping a number on the plate drops it in: straight after an operator, or in place of what's there. */
export function dropIn(c: Calc, n: number): Calc {
  const last = c.expr.slice(-1);
  return OPS.includes(last) && last ? { expr: c.expr + n, done: false } : { expr: String(n), done: false };
}

// ── fuse or flex
export interface Rig { fuse: number; heat: number; over: number; hot: number; full: number; end: 'popped' | 'cooked' | 'held' | null }
export const newRig = (fuse: number): Rig => ({ fuse, heat: 0, over: 0, hot: 0, full: 0, end: null });
/** How long a fuse hangs on once it's past its limit, and how long the flex takes to go up, in seconds. */
export const FUSE_LAG = 0.45, FLEX_LAG = 2.2;
/** Where the flex is heading: 0 is cool, 1 is as hot as the bench can make it. */
export const heatFor = (amps: number, flexAmps: number, maxAmps: number) => clamp((amps / flexAmps - 1) / Math.max(0.2, Math.min(3, maxAmps / flexAmps) - 1), 0, 1);
export function stepRig(r: Rig, amps: number, flexAmps: number, maxAmps: number, dt: number): Rig {
  const through = r.end === 'popped' ? 0 : amps, goal = heatFor(through, flexAmps, maxAmps);
  const heat = r.heat + (goal - r.heat) * (1 - Math.exp(-dt / (goal > r.heat ? 0.8 : 1.6)));
  if (r.end) return { ...r, heat: r.end === 'cooked' ? Math.max(heat, 0.75) : heat };
  const over = fuseHolds(r.fuse, amps) ? 0 : r.over + dt, hot = heat > 0.6 ? r.hot + dt : 0, full = amps >= maxAmps * 0.98 ? r.full + dt : 0;
  return { ...r, heat, over, hot, full, end: over >= FUSE_LAG ? 'popped' : hot >= FLEX_LAG ? 'cooked' : full >= 5 ? 'held' : null };
}
export const flexWord = (heat: number) => heat < 0.06 ? 'cool' : heat < 0.3 ? 'getting warm' : heat < 0.6 ? 'hot' : 'burning';

// ── pick a fuse
export type Pick = 'right' | 'pops' | 'strained' | 'too-big';
export function judgeFuse(watts: number, fuse: number, expect: number): Pick {
  if (fuse === expect) return 'right'; if (fuse > expect) return 'too-big';
  return fuseHolds(fuse, ampsFrom(watts, MAINS)) ? 'strained' : 'pops';
}
export const labStars = (hints: number, free: number, misses: number): 1 | 2 | 3 => hints > free ? 1 : misses ? 2 : 3;
