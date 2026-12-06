// Asta's moveset (COMBAT_AND_BALANCE.md). Canon names from research/data/spells.json (Anti Magic).
// Times in seconds, distances in metres. `anim` = key in characters/poses.js ACTIONS.

export const ASTA_COMBO = [
  { anim: 'attack1', damage: 14, windup: 0.14, active: 0.1, recover: 0.24, range: 2.5, arc: 2.6, knock: 3.5, lunge: 3, trail: 'flat' },
  { anim: 'attack2', damage: 14, windup: 0.14, active: 0.1, recover: 0.24, range: 2.5, arc: 2.6, knock: 3.5, lunge: 3, trail: 'flatRev' },
  { anim: 'attack3', damage: 24, windup: 0.3, active: 0.12, recover: 0.36, range: 2.9, arc: 1.7, knock: 8, lunge: 4, trail: 'vertical', heavy: true, stamina: 10 },
];

export const ANTI_MAGIC_SLASH = {
  anim: 'slash', duration: 0.36, activeStart: 0.05, activeEnd: 0.23, // 180 ms window
  range: 2.8, arc: 2.8, damage: 6, knock: 2, stamina: 8,
};

// Slots 1-4. cost = Anti Magic gauge (Asta has no mana).
export const ASTA_SKILLS = [
  { id: 'bullThrust', name: 'Bull Thrust', short: 'BT', cost: 15, cooldown: 1.5, anim: 'thrust', duration: 0.55,
    dashStart: 0.1, dashEnd: 0.4, distance: 8, radius: 1.3, damage: 22, knock: 7 },
  { id: 'blackSlash', name: 'Black Slash', short: 'BS', cost: 25, cooldown: 2, anim: 'slash', duration: 0.4,
    release: 0.14, speed: 15, range: 4.5, radius: 1.0, damage: 12, knock: 8 }, // Demon-Slayer version: short wave
  { id: 'blackHurricane', name: 'Black Hurricane', short: 'BH', cost: 30, cooldown: 4, anim: 'hurricane', duration: 0.9,
    ticks: [0.3, 0.6], radius: 3.5, damage: 16, knock: 6, spins: 2 },
  { id: 'blackMeteorite', name: 'Black Meteorite', short: 'BM', cost: 35, cooldown: 6, anim: 'meteorite', duration: 1.15,
    leapVelocity: 9, forward: 6, slamAt: 0.72, radius: 4, damage: 34, knock: 9 },
];

export const GAUGE = {
  max: 100, onHit: 4, onCut: 12, onPerfectDodge: 8, decay: 3, decayDelay: 4,
};

export const BLACK_ASTA = {
  duration: 10, drain: 10, moveScale: 1.3, rangeScale: 1.4, damageScale: 1.2, costScale: 0.5, // half-cost skills (free skills were spammable)
};
