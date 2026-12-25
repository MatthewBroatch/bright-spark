/** The sums behind the lab bench. Shared so content tests and ui always agree. */
import type { BenchMeter, BenchSpot, Csa, Water } from './types';

/** UK mains, nominal. */
export const MAINS = 230;

export const ampsFrom = (watts: number, volts: number): number => (volts > 0 ? watts / volts : 0);
export const wattsFrom = (volts: number, amps: number): number => volts * amps;
export const ampsThrough = (volts: number, ohms: number): number => (ohms > 0 ? volts / ohms : 0);

/**
 * BS 1362 plug fuses are slow on a small overload: they carry up to 1.6x their rating
 * for a long time and only surely blow by about 1.9x. We blow at 1.6x, same as the engine.
 */
export const fuseHolds = (rating: number, amps: number): boolean => amps <= rating * 1.6;

/** Smallest fuse on offer that carries the load without complaint. */
export const rightFuse = (watts: number, options: number[], volts = MAINS): number | undefined =>
  [...options].sort((a, b) => a - b).find(f => f >= ampsFrom(watts, volts) - 0.1);

export interface BenchReading {
  display: string;
  /** What it means, in words a beginner can act on. */
  means: string;
  /** Goes off in your hand: a meter that pushes its own power, put on something live. */
  bang?: true;
  /** The meter is wrong: it says dead and it isn't. */
  lie?: true;
}
/** What a bench meter shows. Same rules and same words as the engine's instruments, on a much simpler bench. */
export function benchRead(meter: BenchMeter, spot: BenchSpot, lightOn = false): BenchReading {
  const live = spot.live === 'switch' ? lightOn : spot.live, wiring = spot.wiring ?? 'good', dead = { display: '0 V', means: 'Nothing. No power here.' };
  if (meter.instrument === 'continuity' || meter.instrument === 'insulation') {
    // A proving unit is a 230 volt source too.
    if (live) return { display: 'BANG', means: 'That meter is only for dead wires. This one was live.', bang: true };
    if (meter.broken) return { display: '---', means: 'Nothing on the screen at all.' };
    if (meter.instrument === 'continuity') return wiring === 'cut' ? { display: 'OL', means: 'Not joined up. There’s a break somewhere.' } : { display: '0.05 Ω', means: 'Joined up, all the way.' };
    return wiring === 'nailed' ? { display: '0.01 MΩ', means: 'A tiny number. Power’s getting through the coat.' } : { display: '>999 MΩ', means: 'A huge number. The coat’s doing its job.' };
  }
  if (meter.broken) return live ? { ...dead, lie: true } : dead;
  return live ? { display: '230 V', means: 'Live. That would hurt you.' } : dead;
}

/** Amps a wall cable can carry all day. Same figures as the engine's cableCapacity; a content test holds them together. */
export const CARRIES: Partial<Record<Csa, number>> = { 1: 16, 1.5: 20, 2.5: 27, 4: 37, 6: 47, 10: 64, 16: 85 };

/**
 * Amps in each length of a ring. Sockets are evenly spaced: length 0 runs board to first socket, the last one runs home.
 * `gap` is a length that isn't joined, so everything before it is fed one way and everything after it the other.
 */
export function ringAmps(loads: number[], gap: number | null = null): number[] {
  const n = loads.length, sum = (from: number, to: number) => loads.slice(from, to).reduce((a, b) => a + b, 0);
  if (gap !== null) return Array.from({ length: n + 1 }, (_, i) => (i < gap ? sum(i, gap) : i > gap ? sum(gap, i) : 0));
  const first = loads.reduce((a, amps, k) => a + (amps * (n - k)) / (n + 1), 0);
  return Array.from({ length: n + 1 }, (_, i) => Math.abs(first - sum(0, i)));
}

export type Sized = 'right' | 'trips' | 'cooks' | 'unguarded';
/**
 * Load, then breaker, then cable, each at least as big as the last.
 * trips: the breaker can't carry the load. cooks: the cable can't carry the load, and the breaker lets it.
 * unguarded: fine today, but the breaker would let the cable cook before it tripped.
 */
export function sizeUp(watts: number, breaker: number, cable: Csa): Sized {
  const amps = ampsFrom(watts, MAINS), carries = CARRIES[cable] ?? 0;
  if (breaker < amps) return 'trips';
  return carries < amps ? 'cooks' : carries < breaker ? 'unguarded' : 'right';
}

/** Second figure of the IP number. Made to go under water isn't the same as made to be hosed: 7 and 8 don't promise anything about jets. */
export function staysDry(ip: number, water: Water): boolean {
  return water === 'drips' ? ip >= 1 : water === 'splash' ? ip >= 4 : water === 'jet' ? ip === 5 || ip === 6 : ip >= 7;
}
