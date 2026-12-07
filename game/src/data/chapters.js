// Chapter definitions (STORY_BIBLE.md). Each chapter = arena + waves + boss + scenes + allies.
import { CH1 } from './waves/ch1.js';
import { CH1_SCENES, TIPS as CH1_TIPS } from './dialogue/ch1.js';
import { CH3_SCENES, CH3_TIPS } from './dialogue/ch3.js';

export const CHAPTER_DEFS = {
  ch1: {
    id: 'ch1', title: "Chapter 1: The Boy's Vow", arena: 'hage', allies: [], scenes: CH1_SCENES, tips: { start: CH1_TIPS.lock, ...CH1_TIPS },
    waves: CH1.waves, boss: CH1.boss, starTimes: CH1.starTimes, villagers: 'hage',
    healBetween: { hp: 20, text: 'Wave clear! Charmy left a snack: +20 HP' }, bossHeal: { hp: 60, text: 'Sister Lily patched you up: +60 HP' },
    next: 'ch3',
  },
  ch3: {
    id: 'ch3', title: 'Chapter 3: First Mission', arena: 'sosshi', allies: ['magna', 'noelle'], scenes: CH3_SCENES, tips: CH3_TIPS,
    waves: [
      { banner: "Wave 1: Heath's men", enemies: [['thug', 4]] },
      { banner: 'Wave 2: Ice mages', enemies: [['thug', 3], ['rogueMage', 2]], tip: 'frost' },
      { banner: 'Wave 3: Protect Sosshi!', enemies: [['thug', 4], ['rogueMage', 3]] },
    ],
    boss: { type: 'heath', spawn: { x: 0, z: -10 } }, starTimes: [300, 200], villagers: 'sosshi',
    healBetween: { hp: 25, text: 'Wave clear! Noelle wraps your wounds: +25 HP' }, bossHeal: { hp: 60, text: 'The villagers bring you water: +60 HP' },
    next: null,
  },
};
