// Chapter 2 arena: the Magic Knights Entrance Exam grounds near the Royal Capital (canon setting, our own layout).
// Daylight; a broken stone ring marks the duel field, the examiners' pavilion overlooks it, captains watch from the edge.

const ring = [];
for (let i = 0; i < 14; i++) { // low stone wall segments in a ring, with gaps to walk through
  if (i % 4 === 3) continue;
  const a = (i / 14) * Math.PI * 2, r = 17;
  const along = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a));
  ring.push({ x: Math.sin(a) * r, z: Math.cos(a) * r - 2, w: along ? 6.4 : 1.2, d: along ? 1.2 : 6.4, h: 1.6 });
}

export const EXAM_LAYOUT = {
  half: 30,
  theme: { sky: 'day', light: 'day', grass: 0xe6f0d0, weather: 'leaves' },
  spawn: { x: 0, y: 0, z: 10, yaw: Math.PI },
  enemySpawns: [{ x: -10, z: -6 }, { x: 10, z: -6 }, { x: -12, z: 4 }, { x: 12, z: 4 }, { x: 0, z: -14 }, { x: -6, z: -12 }, { x: 6, z: -12 }],
  church: { x: 0, z: -24, w: 10, d: 7, h: 6, tower: { x: -6.5, z: 0, s: 3, h: 10 } }, // the examiners' pavilion
  ruins: ring,
  houses: [
    { x: -23, z: -14, w: 6, d: 5, ry: Math.PI / 2, roof: 'roofRed' },
    { x: 23, z: -14, w: 6, d: 5, ry: -Math.PI / 2, roof: 'roofRed' },
  ],
  lanterns: [{ x: -4, z: 17 }, { x: 4, z: 17 }, { x: -20, z: 4 }, { x: 20, z: 4 }],
  barrels: [{ x: -21, z: 10 }, { x: 21, z: 10 }],
  crates: [{ x: 22, z: 12 }, { x: -22, z: 12 }],
  trees: [
    { x: -26, z: -26, s: 1.2 }, { x: 26, z: -26, s: 1.2 }, { x: -27, z: 20, s: 1 }, { x: 27, z: 20, s: 1 },
    { x: -14, z: 26, s: 0.9, kind: 'pine' }, { x: 14, z: 26, s: 0.9, kind: 'pine' },
  ],
  bushes: [{ x: -24, z: 0, s: 1 }, { x: 24, z: 0, s: 1 }],
  paths: [{ x: 0, z: 20, w: 4, d: 14 }, { x: 0, z: -2, w: 30, d: 30 }], // the duel field is bare stone/dirt
  grassCount: 420,
  landmarks: [],
  windmill: null,
};
