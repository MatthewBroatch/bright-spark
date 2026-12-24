import type { EngineApi } from '../shared/types';
import { checkGoals } from './goals';
import { applySolution, createInstallation } from './installation';
import { measure } from './instruments';
import { isolation } from './isolation';
import { isLive, solve } from './solve';
import { cableCapacity, voltDrop } from './tables';

export const engine: EngineApi = {
  createInstallation, solve, measure, isLive, checkGoals, isolation, applySolution, cableCapacity, voltDrop,
};
