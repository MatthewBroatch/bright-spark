import { expect, it } from 'vitest'; import { CARRIES, ampsFrom, ringAmps, sizeUp, staysDry } from '../lab'; import { cableCapacity } from '../../engine/tables'; import type { Csa } from '../types';
const loads = [2800, 2600, 1700].map(w => ampsFrom(w, 230)), all = loads.reduce((a, b) => a + b, 0);
it('a ring shares the load, and a gap piles it on one side', () => {
  expect(all).toBeGreaterThan(27); expect(all).toBeLessThan(32);
  const open = ringAmps(loads, 3); expect(open[0]).toBeCloseTo(all); expect(open[3]).toBe(0);
  const ring = ringAmps(loads); expect(ring[0] + ring[3]).toBeCloseTo(all); expect(Math.max(...ring)).toBeLessThan(20);
  const mid = ringAmps(loads, 1); expect(mid[0]).toBeCloseTo(loads[0]); expect(mid[1]).toBe(0); expect(mid[3]).toBeCloseTo(loads[1] + loads[2]);
});
it('load, then breaker, then cable', () => { expect(sizeUp(9500, 45, 10)).toBe('right'); expect(sizeUp(9500, 45, 6)).toBe('right'); expect(sizeUp(9500, 32, 10)).toBe('trips'); expect(sizeUp(9500, 45, 2.5)).toBe('cooks'); expect(sizeUp(2000, 45, 2.5)).toBe('unguarded'); });
it('cables carry what the engine says they do', () => { for (const [c, a] of Object.entries(CARRIES)) expect(cableCapacity(Number(c) as Csa)).toBe(a); });
it('water', () => { expect(staysDry(0, 'drips')).toBe(false); expect(staysDry(4, 'splash')).toBe(true); expect(staysDry(4, 'jet')).toBe(false); expect(staysDry(7, 'jet')).toBe(false); expect(staysDry(7, 'under')).toBe(true); });
