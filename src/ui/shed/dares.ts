import type { Solution } from '../../shared/types';

/** Things to try in the Shed. They tick themselves off. */
export const DARES: Array<{ id: string; text: string; met: (s: Solution) => boolean }> = [
  { id: 'works', text: 'Make something work', met: s => Object.values(s.devices).some(d => d.working) },
  { id: 'bang', text: 'Trip a breaker with a dead short', met: ({ events: e }) => e.some(x => x.kind === 'mcb-trip' && x.reason === 'short-circuit') },
  { id: 'over', text: 'Trip one slowly, with too much on it', met: ({ events: e }) => e.some(x => x.kind === 'mcb-trip' && x.reason === 'overload') },
  { id: 'fuse', text: 'Blow the little fuse in a spur', met: ({ events: e }) => e.some(x => x.kind === 'fuse-blown') },
  { id: 'dim', text: 'Get two lamps glowing half-heartedly', met: s => Object.values(s.devices).filter(d => d.level > 0.03 && d.level < 0.75).length > 1 },
  { id: 'rcd', text: 'Trip an RCD without any bang', met: ({ events: e }) => e.some(x => x.kind === 'rcd-trip') && !e.some(x => x.kind === 'bang') },
  { id: 'case', text: 'Make a metal case live, and see why earths matter', met: ({ events: e }) => e.some(x => x.kind === 'case-live') },
  { id: 'hot', text: 'Cook a cable', met: ({ events: e }) => e.some(x => x.kind === 'cable-overheat') },
];
