/** The smart switch job as the engine sees it: an old two-wire drop to a switch that needs a neutral, and a new three-core lying loose. */
import type { CableSpec, CoreEndRef, TerminalRef, WiringLevel } from '../../shared/types';
import { isolate, off } from '../../content/kit';
import { board, cable, dev, job, lne, way } from './kit';

const locked = (c: CableSpec, ...ends: Array<0 | 1>): CableSpec => ({ ...c, ends: c.ends.map((e, i) => ({ ...e, locked: ends.includes(i as 0 | 1) })) as CableSpec['ends'] });

/** `neighbour` adds a sockets circuit on its own breaker, so a neutral can be borrowed from it. */
export function smartJob({ neighbour = false } = {}): WiringLevel {
  const base = job(
    [
      board([way('W1', 6, 'rcbo'), ...(neighbour ? [way('W2', 20, 'rcbo')] : [])]),
      dev('rose', 'ceiling-rose'), dev('sw', 'switch-smart'), ...(neighbour ? [dev('sock', 'socket')] : []),
    ],
    [
      locked(cable('feed', lne('cu', 'W1.L', 'W1.N', 'W1.E'), lne('rose', 'LOOP'), { m: 12 }), 0),
      cable('old', { L: 'rose.LOOP', N: 'rose.SL', E: 'rose.E' }, { L: 'sw.L', N: 'sw.OUT', E: 'sw.E' }, { m: 4 }),
      cable('new', {}, {}, { m: 4, kind: 'three-core-earth' }),
      ...(neighbour ? [locked(cable('power', lne('cu', 'W2.L', 'W2.N', 'W2.E'), lne('sock'), { csa: 2.5 }), 0)] : []),
    ],
    { startsLive: true, goals: [
      { id: 'isolated', kind: 'isolated-first' },
      { id: 'table', kind: 'truth-table', rows: [{ set: { sw: true }, working: ['rose', 'sw'] }, { set: { sw: false }, working: ['sw'], dead: ['rose'] }] },
      { id: 'in-line', kind: 'switch-in-line', switch: 'sw' },
      { id: 'rose-way-round', kind: 'polarity', device: 'rose' },
      { id: 'switch-way-round', kind: 'polarity', device: 'sw' },
      { id: 'earthed', kind: 'earthed', device: 'sw' },
      { id: 'quiet', kind: 'no-trip' },
      { id: 'inspection', kind: 'safe' },
    ] },
  );
  const landings: Record<CoreEndRef, TerminalRef> = {
    ...off('old', 0), ...off('old', 1),
    'new:0:B': 'rose.LOOP', 'new:0:K': 'rose.N', 'new:0:G': 'rose.SL', 'new:0:E': 'rose.E',
    'new:1:B': 'sw.L', 'new:1:K': 'sw.N', 'new:1:G': 'sw.OUT', 'new:1:E': 'sw.E',
  };
  const test = isolate('W1', 'rose').map(a => (a.t === 'measure' ? { ...a, a: a.a.replace('rose.L', 'rose.LOOP') } : a));
  return { ...base, id: neighbour ? 'smart-switch-two-circuits' : 'smart-switch', solution: { landings, log: test } };
}
