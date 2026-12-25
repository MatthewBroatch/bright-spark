import type { Chapter } from '../shared/types';

export const chapters: Chapter[] = [
  { id: 'yard', title: 'The Yard', strap: 'Batteries, bulbs and one small fire.', about: 'What a circuit is, what volts, amps and watts are, and what a fuse is for.', levels: ['first-light', 'two-bulbs', 'watts-watt'] },
  { id: 'first-day', title: 'First Day', strap: 'Real mains, real manners.', about: 'Plugs, cables, the board, and how to be sure something is dead.', levels: ['plug-top', 'inside-a-cable', 'the-board', 'off-and-dead', 'dead-certain', 'spot-the-bodge'] },
  { id: 'light', title: 'Let There Be Light', strap: 'Look up.', about: 'How lighting circuits travel, what a smart switch needs, and how several switches share one lamp.', levels: ['join-and-loop', 'one-way', 'loop-along', 'no-neutral', 'stairs', 'long-hall'] },
  { id: 'ring', title: 'Ring the Changes', strap: 'Sockets, spurs and serious amps.', about: 'Power circuits: rings, fused spurs, showers, and bathrooms.', levels: ['ring-bench', 'ring-main', 'spur', 'big-amps', 'shower-power', 'splash-test', 'wet-zones'] },
  { id: 'switch-on', title: 'The Big Switch-On', strap: 'Christmas Eve. No pressure.', about: 'Finding faults, fixing the pub, and lighting the street.', levels: ['dead-meters', 'nail-in-the-wall', 'switch-on'] },
];
