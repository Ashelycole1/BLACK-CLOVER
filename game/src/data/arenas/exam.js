// The capital (our own city plan). The duelling field sits in the middle: a broken stone ring under tiered stands.
// Around it: town blocks, a market street from the south gate, the citadel to the north, all inside the city wall.
const ring = [];
for (let i = 0; i < 14; i++) { // low stone wall segments in a ring, with gaps to walk through
  if (i % 4 === 3) continue;
  const a = (i / 14) * Math.PI * 2, r = 17, along = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a));
  ring.push({ x: Math.sin(a) * r, z: Math.cos(a) * r - 2, w: along ? 6.4 : 1.2, d: along ? 1.2 : 6.4, h: 1.6 });
}
const H = 54, Q = Math.PI / 2, townhouses = [];
const row = (x0, z0, dx, dz, n, ry) => { for (let i = 0; i < n; i++) townhouses.push({ x: x0 + dx * i, z: z0 + dz * i, ry, w: 5.6 + (i % 3) * 0.6, d: 6, floors: 2 + ((i * 7 + n) % 3 > 0 ? 1 : 0) + (i % 4 === 1 ? 1 : 0), roof: ['roofSlate', 'roofTeal', 'roofSlate', 'roofRed'][(i + n) % 4] }); };
row(-47, -30, 0, 7.4, 10, Q); row(47, -30, 0, 7.4, 10, -Q); // along the east and west walls
row(-34, 30, 0, 7.2, 3, Q); row(34, 30, 0, 7.2, 3, -Q);
row(-8.5, 28, 0, 7.4, 3, Q); row(8.5, 28, 0, 7.4, 3, -Q); // the market street
row(-20, 47.5, 7.2, 0, 2, Math.PI); row(14, 47.5, 7.2, 0, 2, Math.PI);

export const EXAM_LAYOUT = {
  half: H, map: 'capital', name: 'The Capital',
  theme: { sky: 'day', light: 'day', grass: 0xe6f0d0, weather: 'leaves' },
  spawn: { x: 0, y: 0, z: 10, yaw: Math.PI },
  enemySpawns: [{ x: -10, z: -6 }, { x: 10, z: -6 }, { x: -12, z: 4 }, { x: 12, z: 4 }, { x: 0, z: -14 }, { x: -6, z: -12 }, { x: 6, z: -12 }],
  ruins: ring, townhouses,
  stands: [{ x: -26.5, z: -2, w: 26, ry: Q }, { x: 26.5, z: -2, w: 26, ry: -Q, canopy: 'clothRed' }, { x: 0, z: -27, w: 26, tiers: 5 }],
  citadels: [{ x: 0, z: -45 }],
  boundary: 'city',
  ringFountains: [{ x: -21, z: 33 }, { x: 21, z: 33 }],
  stalls: [{ x: -21, z: 41, cloth: 'clothTeal', ry: Math.PI }, { x: 21, z: 41, ry: Math.PI }, { x: -27, z: 24 }, { x: 27, z: 24, cloth: 'clothTeal' }, { x: -15, z: 26, ry: Q, cloth: 'clothTeal' }, { x: 15, z: 26, ry: -Q }],
  lanterns: [{ x: -4, z: 22 }, { x: 4, z: 22 }, { x: -4, z: 36 }, { x: 4, z: 36 }, { x: -20, z: 14 }, { x: 20, z: 14 }, { x: -38, z: -10 }, { x: 38, z: -10 }, { x: -38, z: 14 }, { x: 38, z: 14 }],
  barrels: [{ x: -24, z: 26 }, { x: 24, z: 26 }, { x: 13, z: 41 }], crates: [{ x: 28, z: 42 }, { x: -28, z: 42 }, { x: -13, z: 40.5 }],
  trees: [[-20, 20], [20, 20], [-38, -30], [38, -30], [-39, 24], [39, 24], [-24, -40], [24, -40], [-39, 4], [39, 4], [-27, 34], [27, 34]].map(([x, z], i) => ({ x, z, s: 0.95 + (i % 3) * 0.1 })), edgeTrees: 0,
  bushes: [[-18, 22], [18, 22], [-25, 30], [25, 30], [-17, 36], [17, 36]].map(([x, z]) => ({ x, z, s: 1 })),
  waystones: [{ x: -13.5, z: 16, h: 5 }, { x: 13.5, z: 16, h: 5 }, { x: -15, z: -20, h: 5.4 }, { x: 15, z: -20, h: 5.4 }],
  paths: [{ x: 0, z: 34, w: 8, d: 42 }, { x: 0, z: -2, w: 30, d: 30 }, { x: 0, z: 23, w: 78, d: 6 }, { x: -39, z: -4, w: 6, d: 78 }, { x: 39, z: -4, w: 6, d: 78 }, { x: 0, z: -36, w: 80, d: 7 }, { x: -21, z: 34, w: 15, d: 16 }, { x: 21, z: 34, w: 15, d: 16 }],
  dress: false, grassCount: 380, landmarks: [], windmill: null,
};
