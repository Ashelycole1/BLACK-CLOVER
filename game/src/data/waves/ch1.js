// Chapter 1: The Boy's Vow. Hage at dusk. Spawn points ring the village square.

export const SPAWNS = [
  { x: -12, z: -2 }, { x: 12, z: -2 }, { x: -10, z: 14 }, { x: 10, z: 16 }, { x: 0, z: 20 }, { x: -20, z: 4 }, { x: 20, z: 6 },
];

export const CH1 = {
  waves: [
    { banner: 'Wave 1: Hired thugs', enemies: [['thug', 3]], tip: 'attack' },
    { banner: 'Wave 2: A rogue mage joins in', enemies: [['thug', 2], ['rogueMage', 1]], tip: 'slash' },
    { banner: 'Wave 3: Hold the square!', enemies: [['thug', 4], ['rogueMage', 2]], tip: 'skills' },
  ],
  boss: { type: 'revchi', spawn: { x: 0, z: -6 } },
  starTimes: [240, 160], // seconds for 2 and 3 stars (plus a no-heavy-damage bonus)
};
