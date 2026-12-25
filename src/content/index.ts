/** Everything the player reads or wires. Pure data. */
import type { GameContent } from '../shared/types';
import { callouts } from './callouts';
import { chapters } from './chapters';
import { characters } from './characters';
import { codex } from './codex';
import { firstLight, twoBulbs } from './jobs/1-yard';
import { wattsWatt } from './jobs/1-shed';
import { deadCertain, plugTop, spotTheBodge, theBoard } from './jobs/2-first-day';
import { longHall, loopAlong, noNeutral, oneWay, stairs } from './jobs/3-light';
import { ringMain, showerPower, spur, wetZones } from './jobs/4-ring';
import { nailInTheWall, switchOn } from './jobs/5-switch-on';
import { deadMeters, insideACable, joinAndLoop, offAndDead } from './jobs/6-benches';
import { bigAmps, ringBench, splashTest } from './jobs/7-power-benches';
import { quiz } from './quiz';

export const content: GameContent = {
  characters,
  chapters,
  levels: [
    firstLight, twoBulbs, wattsWatt,
    plugTop, insideACable, theBoard, offAndDead, deadCertain, spotTheBodge,
    joinAndLoop, oneWay, loopAlong, noNeutral, stairs, longHall,
    ringBench, ringMain, spur, bigAmps, showerPower, splashTest, wetZones,
    deadMeters, nailInTheWall, switchOn,
  ],
  codex,
  quiz,
  callouts,
};
