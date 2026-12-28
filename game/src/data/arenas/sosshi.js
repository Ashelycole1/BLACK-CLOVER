// Chapter 3 arena: Sosshi, a village in the Forsaken Realm (canon), the Black Bulls' first mission.
// Our own layout. Night; Heath Graice's ice magic has frozen part of the village (crystals, frost patches).

export const SOSSHI_LAYOUT = {
  half: 42, map: 'snow', name: 'Sosshi',
  theme: { sky: 'night', light: 'night', grass: 0xc9dbe6, leaves: 0x9fb8c4, frost: true, flowers: [0xbfe6ff, 0xffffff], pines: 0.85, weather: 'snow' },
  spawn: { x: 0, y: 0, z: 16, yaw: Math.PI },
  enemySpawns: [{ x: -14, z: 2 }, { x: 14, z: 0 }, { x: -9, z: -12 }, { x: 10, z: -14 }, { x: 0, z: -20 }, { x: -20, z: -6 }, { x: 21, z: -8 }],
  // a snowbound mountain settlement: log cabins inside a palisade, a longhouse to the north, ice breaking through
  cabins: [
    { x: 0, z: -24, w: 15, d: 7, h: 3 }, // the longhouse
    { x: -15, z: 12 }, { x: 15, z: 11, w: 6.4 }, { x: -19, z: -4, ry: Math.PI / 2, w: 6 }, { x: 19, z: -3, ry: -Math.PI / 2, w: 6 }, { x: -14, z: -17, w: 6 }, { x: 14, z: -18, w: 6 },
    { x: -33, z: 8, ry: Math.PI / 2 }, { x: 33, z: 10, ry: -Math.PI / 2 }, { x: -32, z: -14, ry: Math.PI / 2 }, { x: 33, z: -16, ry: -Math.PI / 2 }, { x: -14, z: 31, ry: Math.PI }, { x: 14, z: 31, ry: Math.PI }, { x: -28, z: 30, ry: Math.PI },
  ],
  watchtowers: [{ x: -9, z: 38, snow: true }, { x: 9, z: 38, snow: true }, { x: -37, z: -36, snow: true, h: 9 }],
  iceSpires: [{ x: -26, z: -30, h: 15 }, { x: 27, z: -31, h: 11 }, { x: 30, z: 27, h: 9 }],
  campfires: [{ x: -4, z: 22 }], stalls: [{ x: 24, z: 20, ry: Math.PI, cloth: 'clothTeal' }], tents: [{ x: 34, z: -3, ry: 0 }],
  boundary: 'palisade',
  crates: [{ x: -9, z: 9 }, { x: -8, z: 10.2, s: 0.9 }],
  barrels: [{ x: 9, z: 8 }, { x: 10.2, z: 8.6 }, { x: -16, z: 7.5 }],
  lanterns: [{ x: 3, z: 10 }, { x: -3, z: 2 }, { x: 3, z: -6 }, { x: -3, z: -13 }],
  fences: [{ x1: -27, z1: 20, x2: -18, z2: 20 }, { x1: 18, z1: 20, x2: 27, z2: 20 }, { x1: 22, z1: 8, x2: 22, z2: 17 }],
  trees: [
    { x: -24, z: -22, s: 1.2, kind: 'pine' }, { x: -26, z: 6, s: 1, kind: 'pine' }, { x: 25, z: -24, s: 1.1, kind: 'pine' },
    { x: 26, z: 4, s: 1.2, kind: 'pine' }, { x: -22, z: 24, s: 1, kind: 'pine' }, { x: 24, z: 24, s: 1.1, kind: 'pine' },
    { x: -5, z: 26, s: 0.9, kind: 'pine' }, { x: 6, z: 26, s: 1, kind: 'pine' }, { x: -27, z: -12, s: 0.9 },
  ],
  bushes: [{ x: -8, z: -5, s: 1 }, { x: 9, z: 3, s: 0.9 }],
  rocks: [{ x: 12, z: 22, s: 1 }, { x: -14, z: 22, s: 0.8 }, { x: 22, z: 12, s: 1.1 }],
  // Heath Graice's ice: crystal clusters and frozen ground
  ice: [{ x: -6, z: -8, s: 1.2 }, { x: 7, z: -9, s: 1 }, { x: -11, z: 3, s: 0.8 }, { x: 12, z: -4, s: 1.1 }, { x: 0, z: -14, s: 1.4 }, { x: -22, z: -21, s: 1.6 }, { x: 22, z: -24, s: 1.5 }, { x: -29, z: -3, s: 1.2 },
    { x: -17, z: -12, s: 0.9 }, { x: 17, z: 4, s: 0.7 }],
  frostPatches: [{ x: -24, z: -27, r: 9 }, { x: 26, z: -28, r: 7 }, { x: 29, z: 26, r: 6 }, { x: 0, z: -9, r: 6 }, { x: -9, z: -4, r: 3.5 }, { x: 10, z: -6, r: 4 }, { x: -4, z: 6, r: 2.5 }, { x: 6, z: 12, r: 2 }],
  waystones: [{ x: -4, z: 12 }, { x: 4, z: -1, h: 4.4 }, { x: -23, z: 9, h: 3.4 }],
  paths: [{ x: 0, z: 10, w: 4, d: 64 }, { x: 0, z: 5, w: 60, d: 3.5 }],
  dress: false, edgeTrees: 26, grassCount: 170,
  landmarks: [],
  windmill: null,
};
