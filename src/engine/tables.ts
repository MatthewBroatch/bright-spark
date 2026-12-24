/** Published design figures. Sources are listed in README.md. */
import type { CableSpec, Csa } from '../shared/types';

/** Copper conductor resistance at 20 °C, milliohms per metre. */
export const MILLIOHM_PER_M: Record<Csa, number> = {
  0.75: 24.5, 1: 18.1, 1.5: 12.1, 2.5: 7.41, 4: 4.61, 6: 3.08, 10: 1.83, 16: 1.15, 25: 0.727,
};

/** The earth inside twin and earth is usually thinner than the live cores. */
const REDUCED_CPC: Partial<Record<Csa, Csa>> = { 1.5: 1, 2.5: 1.5, 4: 1.5, 6: 2.5, 10: 4, 16: 6 };

export const isEarthColour = (c: string) => c === 'bare' || c === 'green-yellow';

export function coreOhms(spec: CableSpec, csa: Csa, coreColour: string): number {
  const fixed = spec.kind === 'twin-earth' || spec.kind === 'three-core-earth';
  const size = fixed && isEarthColour(coreColour) ? REDUCED_CPC[csa] ?? csa : csa;
  return (MILLIOHM_PER_M[size] * Math.max(0.1, spec.lengthM)) / 1000;
}

/** Twin and earth, Reference Method C, amps. 0.75 is only made as flex; 25 is the two-core PVC cable figure. */
const CAPACITY_T_AND_E: Record<Csa, number> = {
  0.75: 6, 1: 16, 1.5: 20, 2.5: 27, 4: 37, 6: 47, 10: 64, 16: 85, 25: 112,
};
/** Flexible cords, amps. */
const CAPACITY_FLEX: Partial<Record<Csa, number>> = { 0.75: 6, 1: 10, 1.5: 16, 2.5: 25, 4: 32 };

/** Volt drop, millivolts per amp per metre, there and back. */
const MV_PER_A_M: Record<Csa, number> = {
  0.75: 62, 1: 44, 1.5: 29, 2.5: 18, 4: 11, 6: 7.3, 10: 4.4, 16: 2.8, 25: 1.75,
};

export const cableCapacity = (csa: Csa): number => CAPACITY_T_AND_E[csa];

export function capacityFor(kind: CableSpec['kind'], csa: Csa): number {
  return (kind === 'flex' ? CAPACITY_FLEX[csa] : undefined) ?? CAPACITY_T_AND_E[csa];
}

export const voltDrop = (csa: Csa, amps: number, metres: number): number => (MV_PER_A_M[csa] * amps * metres) / 1000;
