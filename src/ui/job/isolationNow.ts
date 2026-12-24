import { engine } from '../../engine';
import type { Action, IsolationReport, WiringLevel } from '../../shared/types';

/**
 * The checklist as things stand now, which is not the same as the goal. The goal remembers that you isolated
 * before you started; once you switch back on the board is live, so the list starts again from nothing.
 */
export function isolationNow(level: WiringLevel, log: Action[]): { report: IsolationReport; again: boolean } {
  let i = -1;
  log.forEach((a, k) => { if (a.t === 'power-on') i = k; });
  if (i < 0) return { report: engine.isolation(level, log), again: false };
  const live: WiringLevel = {
    ...level,
    devices: level.devices.map(d => d.type !== 'consumer-unit' ? d : {
      ...d, state: { ...d.state, on: true, ways: Object.fromEntries((d.props?.ways ?? []).map(w => [w.id, { on: true }])) },
    }),
  };
  return { report: engine.isolation(live, log.slice(i + 1)), again: true };
}
