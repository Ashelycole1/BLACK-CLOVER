// Chapter 3 arena: Sosshi, a village in the Forsaken Realm (canon), the Black Bulls' first mission.
// Our own layout. Night; Heath Graice's ice magic has frozen part of the village (crystals, frost patches).

export const SOSSHI_LAYOUT = {
  half: 30,
  theme: { sky: 'night', light: 'night', grass: 0xc9dbe6, leaves: 0x9fb8c4, frost: true, weather: 'snow' },
  spawn: { x: 0, y: 0, z: 16, yaw: Math.PI },
  enemySpawns: [{ x: -14, z: 2 }, { x: 14, z: 0 }, { x: -9, z: -12 }, { x: 10, z: -14 }, { x: 0, z: -20 }, { x: -20, z: -6 }, { x: 21, z: -8 }],
  church: { x: 0, z: -21, w: 7, d: 9, h: 5, tower: { x: 4.9, z: -2.4, s: 2.6, h: 8 } }, // the village chapel
  houses: [
    { x: -15, z: 12, w: 6, d: 5, ry: 0, roof: 'roofSlate' },
    { x: 15, z: 11, w: 6, d: 4.5, ry: 0, roof: 'roofSlate' },
    { x: -19, z: -4, w: 5, d: 5, ry: Math.PI / 2, roof: 'roofBrown' },
    { x: 19, z: -3, w: 5.5, d: 5, ry: -Math.PI / 2, roof: 'roofSlate' },
    { x: -12, z: -17, w: 5, d: 4, ry: 0, roof: 'roofBrown', chimney: false },
    { x: 13, z: -18, w: 5, d: 4, ry: 0, roof: 'roofSlate' },
  ],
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
  ice: [{ x: -6, z: -8, s: 1.2 }, { x: 7, z: -9, s: 1 }, { x: -11, z: 3, s: 0.8 }, { x: 12, z: -4, s: 1.1 }, { x: 0, z: -14, s: 1.4 },
    { x: -17, z: -12, s: 0.9 }, { x: 17, z: 4, s: 0.7 }],
  frostPatches: [{ x: 0, z: -9, r: 6 }, { x: -9, z: -4, r: 3.5 }, { x: 10, z: -6, r: 4 }, { x: -4, z: 6, r: 2.5 }, { x: 6, z: 12, r: 2 }],
  paths: [{ x: 0, z: 0, w: 4, d: 48 }, { x: 0, z: 5, w: 40, d: 3.5 }],
  grassCount: 500,
  landmarks: [],
  windmill: null,
};
