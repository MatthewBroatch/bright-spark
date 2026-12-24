import type { CodexEntry } from '../../shared/types';
import { basics } from './basics';
import { board } from './board';
import { lighting } from './lighting';
import { power } from './power';
import { safety } from './safety';
import { testing } from './testing';

export const codex: CodexEntry[] = [...basics, ...board, ...lighting, ...power, ...safety, ...testing];
