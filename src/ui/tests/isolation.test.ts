import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { engine } from '../../engine';
import type { Action, WiringLevel } from '../../shared/types';
import { isolationNow } from '../job/isolationNow';

const jobs = content.levels.filter((l): l is WiringLevel => l.kind === 'wiring' && l.goals.some(g => g.kind === 'isolated-first'));

describe('the isolation checklist shows how things stand now', () => {
  for (const level of jobs) {
    const full = engine.applySolution(level, engine.createInstallation(level)).log.filter(a => a.t !== 'power-on');
    it(`${level.id}: complete once isolated, empty again after switching on`, () => {
      expect(isolationNow(level, full).report.complete).toBe(true);
      const after = isolationNow(level, [...full, { t: 'power-on' }]);
      expect(after.again).toBe(true);
      expect(after.report.steps.filter(s => s.done).map(s => s.id)).toEqual([]);
    });
    it(`${level.id}: can be earned again`, () => {
      const cu = level.devices.find(d => d.type === 'consumer-unit')!;
      const off: Action[] = cu.props!.ways!.filter(w => w.kind !== 'spare').flatMap(w => [{ t: 'way' as const, device: cu.id, way: w.id, on: false }, { t: 'lock' as const, device: cu.id, way: w.id }]);
      const tests = full.filter(a => a.t === 'prove' || a.t === 'measure');
      expect(isolationNow(level, [...full, { t: 'power-on' }, { t: 'main', device: cu.id, on: false }, ...off, ...tests]).report.complete).toBe(true);
    });
  }
  it('covers the jobs that ask for it', () => expect(jobs.length).toBeGreaterThanOrEqual(3));
});
