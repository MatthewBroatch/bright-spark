import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import type { WiringLevel } from '../../shared/types';
import { engine } from '../engine';
import { goalDevices } from '../board/edit';
import { along, lengthOf, planRun } from '../board/trace';
import { buildModel, restingPlaces } from '../board/model';

const jobs = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring');
const plan = (l: WiringLevel, i = engine.applySolution(l, engine.createInstallation(l)).inst) => { const rest = restingPlaces(l); return planRun(l, i, x => buildModel(l, x, rest)); };
const job = (id: string) => jobs.find(l => l.id === id)!;

describe('the power run', () => {
  it.each(jobs.map(l => [l.id, l] as const))('%s: done right, power reaches everything it should', (_, l) => {
    const p = plan(l); expect(p.halt).toEqual([]); expect(p.trace.runs.length).toBeGreaterThan(0); expect(p.trace.stops).toEqual([]);
    const fed = new Set(p.trace.loads.map(x => x.device));
    for (const d of goalDevices(l)) if (p.on.devices[d].spec.type !== 'consumer-unit') expect(p.sol.devices[d].working ? fed.has(d) : true, d).toBe(true);
    for (const r of p.trace.runs) { expect(r.t1).toBeGreaterThan(r.t0); expect(Number.isFinite(r.len)).toBe(true); }
    // Everywhere current flows is on the route, and nothing sets off before its feed arrives.
    for (const [k, a] of Object.entries(p.sol.coreAmps)) if (Math.abs(a) > 0.001) expect(p.trace.runs.some(r => r.key === k), k).toBe(true);
    for (const r of p.trace.runs) if (r.t0 > 0) expect(p.trace.runs.some(o => o !== r && o.t1 <= r.t0 + 0.001)).toBe(true);
  });
  it('goes through the switch before the light', () => { const t = plan(job('one-way')).trace; expect(t.switches[0].t).toBeLessThan(t.loads[0].t); });
  it('comes back on neutral after the light, not before', () => { const t = plan(job('one-way')).trace, home = t.runs.filter(r => r.home); expect(home.length).toBeGreaterThan(0); for (const r of home) expect(r.t0).toBeGreaterThan(t.loads[0].t); });
  it('splits both ways round a ring', () => { const t = plan(job('ring-main')).trace; expect(t.runs.filter(r => r.t0 === 0 && !r.home).length).toBe(2); });
  it.each(jobs.filter(l => !l.startsLive).map(l => [l.id, l] as const))('%s: nothing wired, it stops at a real place', (_, l) => {
    const p = plan(l, engine.createInstallation(l)); if (p.halt.length) return;
    expect(p.trace.stops.length + p.trace.loads.length).toBeGreaterThan(0); for (const s of p.trace.stops) expect(Number.isFinite(s.at.x + s.at.y)).toBe(true);
  });
  it('stops at the gap when the neutral is missing: through the lamp and out to the loose end', () => {
    const l = job('one-way'), i = engine.applySolution(l, engine.createInstallation(l)).inst, n = Object.entries(i.landings).find(([, t]) => t === 'rose.N')![0], p = plan(l, { ...i, landings: { ...i.landings, [n]: null } });
    expect(p.trace.loads).toEqual([]); expect(p.trace.stops.some(s => s.ref === 'rose.N')).toBe(true);
  });
  it('a dead short takes the power to the fault and no further', () => {
    const l = job('one-way'), i = engine.applySolution(l, engine.createInstallation(l)).inst, n = Object.entries(i.landings).find(([, t]) => t === 'rose.N')![0], p = plan(l, { ...i, landings: { ...i.landings, [n]: 'rose.LOOP' } });
    expect(p.halt.some(e => e.kind === 'bang')).toBe(true); expect(p.trace.runs.length).toBeGreaterThan(0);
  });
  it('finds points along a line', () => { const l = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]; expect(lengthOf(l)).toBe(20); expect(along(l, 0.75)).toEqual({ x: 10, y: 5 }); });
});
