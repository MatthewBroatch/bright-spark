/** After the finale: a bench on hunting faults, then the phone keeps ringing. */
import type { GameContent } from '../../shared/types';
import { coldBoiler, halfDead, kitchenTrips } from './1-sockets';
import { daftLight, deadShower, oneRoomDark } from './2-lights-and-shower';
import { usualSuspects } from './bench';

export const callouts: NonNullable<GameContent['callouts']> = {
  bench: usualSuspects,
  cases: [halfDead, kitchenTrips, daftLight, oneRoomDark, coldBoiler, deadShower],
};
