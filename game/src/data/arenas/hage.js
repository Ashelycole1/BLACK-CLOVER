// Chapter 1 arena layout: Hage, a poor farming village in the Forsaken Realm (STORY_BIBLE.md).
// Our own layout. Units are metres. Origin = village square. -Z = north (church), +X = east (ruined tower).
// Keep clear of data/waves/ch1.js SPAWNS.

export const ARENA_HALF = 30;
export const PLAYER_SPAWN = { x: 0, y: 0, z: 6, yaw: Math.PI };

export const HAGE_LAYOUT = {
  church: { x: 0, z: -19, w: 9, d: 12, h: 6.5, tower: { x: -6.6, z: -3.6, s: 3.4, h: 11 } },
  houses: [
    { x: -15, z: -7, w: 7, d: 5, ry: 0, roof: 'roofRed' }, // orphanage
    { x: 15, z: -9, w: 6, d: 5, ry: 0, roof: 'roofBrown' },
    { x: -17.5, z: 10, w: 6, d: 5, ry: Math.PI / 2, roof: 'roofRed' },
    { x: -11, z: 24, w: 6, d: 4.5, ry: Math.PI, roof: 'roofBrown', chimney: false },
    { x: 9, z: -18.5, w: 5, d: 4, ry: 0, roof: 'roofRed', chimney: false },
    { x: 22, z: -1, w: 5, d: 5, ry: -Math.PI / 2, roof: 'roofRed' },
  ],
  well: { x: 5, z: 3 },
  ruins: [ // ruined watchtower east (Revchi's hideout later)
    { x: 20, z: 16, w: 7, d: 1.2, h: 4.5 }, { x: 23, z: 19.5, w: 1.2, d: 6, h: 3.2 }, { x: 17, z: 20, w: 1.2, d: 4, h: 2.2 },
    { x: 20, z: 23, w: 5, d: 1.2, h: 1.4 },
  ],
  crates: [{ x: 8, z: 10 }, { x: 9.3, z: 10 }, { x: 8.6, z: 10, y: 1.1 }, { x: -11, z: -3.4, s: 0.9 }],
  barrels: [{ x: 10.5, z: 11 }, { x: -12.2, z: -3.6 }, { x: 12.4, z: -5.8 }, { x: 18.4, z: -6 }],
  lanterns: [{ x: 3, z: -6 }, { x: -3, z: 9 }, { x: 3, z: 15 }, { x: -3, z: -12 }],
  fences: [
    { x1: -27, z1: 12, x2: -13, z2: 12 }, { x1: -13, z1: 12, x2: -13, z2: 18 },
    { x1: 14, z1: -14, x2: 27, z2: -14 }, { x1: 14, z1: -14, x2: 14, z2: -24 },
  ],
  trees: [
    { x: -24, z: -20, s: 1.2 }, { x: -22, z: -12, s: 1, kind: 'pine' }, { x: 24, z: -26, s: 1.1, kind: 'pine' },
    { x: 26, z: 8, s: 0.9 }, { x: -25, z: 25, s: 1.3 }, { x: 6, z: 25, s: 1 }, { x: -6, z: 26, s: 0.9, kind: 'pine' },
    { x: -26, z: 2, s: 1.1 }, { x: 26, z: 26, s: 1.2, kind: 'pine' }, { x: -14, z: -26, s: 1 }, { x: 15, z: 26, s: 0.95 },
  ],
  bushes: [{ x: -9, z: -9, s: 1 }, { x: 11, z: -4, s: 0.9 }, { x: -6, z: 15, s: 1.1 }, { x: 18, z: 10, s: 1 }, { x: -20, z: -2, s: 1 }],
  rocks: [{ x: 14, z: 21, s: 1 }, { x: -22, z: 20, s: 0.8 }, { x: 24, z: 12, s: 1.2 }, { x: -8, z: -24, s: 0.7 }],
  paths: [{ x: 0, z: 0, w: 4, d: 50 }, { x: 0, z: 2, w: 44, d: 4 }, { x: 0, z: -11, w: 3, d: 3 }],
  wheat: [{ x: -20, z: 19, w: 12, d: 12, count: 180 }, { x: 20.5, z: -19, w: 11, d: 9, count: 140 }],
  // imported CC0 landmarks (docs/ASSETS.md): matched by model name; size = longest side in metres
  windmill: { x: -40, z: -24, ry: 0.9, scale: 1.4 }, // our Forma windmill with spinning sails (world/ambience.js)
  landmarks: [
    { match: 'watermill', x: 40, z: 30, size: 11, ry: -2.2 },
    { match: 'fountain', x: -8, z: -1.5, size: 3.6, collide: 3.4 },
  ],
};
