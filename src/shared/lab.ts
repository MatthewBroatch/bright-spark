/** The sums behind the lab bench. Shared so content tests and ui always agree. */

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
