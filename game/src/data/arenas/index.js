// Arena registry: chapters reference arenas by id.
import { HAGE_LAYOUT, PLAYER_SPAWN } from './hage.js';
import { SPAWNS } from '../waves/ch1.js';
import { SOSSHI_LAYOUT } from './sosshi.js';
import { EXAM_LAYOUT } from './exam.js';

export const ARENAS = {
  hage: { ...HAGE_LAYOUT, half: 30, theme: { sky: 'dusk', light: 'dusk', weather: 'leaves' }, spawn: PLAYER_SPAWN, enemySpawns: SPAWNS },
  sosshi: SOSSHI_LAYOUT,
  exam: EXAM_LAYOUT,
};
