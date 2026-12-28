// The open world map (our own geography). Metres, x east, z south, origin = middle of the map. Every arena keeps its own
// coordinates; the world is laid out around whichever region is "home", so missions never need to know about the map.
export const WORLD = { half: 300, cell: 4 };

export const REGIONS = {
  village: { arena: 'hage', x: -20, z: 170, chapter: 'ch1', title: 'Hage Village', sub: 'Farm country at the edge of the realm' },
  capital: { arena: 'exam', x: 160, z: -110, chapter: 'ch2', title: 'The Capital', sub: 'Walls, markets and the duelling field' },
  snow: { arena: 'sosshi', x: -190, z: -140, chapter: 'ch3', title: 'Sosshi', sub: 'A settlement under the ice' },
};

// roads leave through the gates; each is a chain of map points
export const ROADS = [
  { name: 'The Long Lane', w: 5, pts: [[-20, 124], [-20, 92], [10, 62], [62, 40], [104, 40], [138, 22], [160, -4], [160, -56]] },
  { name: 'Frostward Road', w: 4, pts: [[-66, 172], [-112, 160], [-146, 112], [-150, 52], [-178, 0], [-190, -52], [-190, -98]] },
  { name: 'The High Pass', w: 4, pts: [[-190, -52], [-130, -36], [-70, -58], [-8, -40], [62, -52], [106, -112]] },
];

export const RIVER = { w: 11, depth: 1.5, pts: [[40, -300], [34, -200], [22, -120], [34, -58], [62, -8], [83, 40], [100, 96], [150, 150], [210, 210], [300, 240]] };
export const LAKES = [{ name: 'Mirrorwell', x: 218, z: 168, r: 44, depth: 2.2 }, { name: 'Saltglass Tarn', x: -90, z: -160, r: 34, depth: 1.2, ice: true }];

// flat places with something to find. kind: camp (fight), shrine (rest + fast travel), ruin, crossing
export const SITES = [
  { id: 'bridge', kind: 'crossing', name: 'Harrow Bridge', x: 83, z: 40, r: 12 },
  { id: 'lane', kind: 'shrine', name: 'Lane Shrine', x: 24, z: 88, r: 11 },
  { id: 'pass', kind: 'shrine', name: 'Pass Shrine', x: -62, z: -34, r: 11 },
  { id: 'cinder', kind: 'shrine', name: 'Cinder Shrine', x: -170, z: 92, r: 11 },
  { id: 'toll', kind: 'camp', name: 'Toll Camp', x: 118, z: 72, r: 19, enemies: [['thug', 4]] },
  { id: 'quarry', kind: 'camp', name: 'Old Quarry Camp', x: -96, z: 72, r: 19, enemies: [['thug', 3], ['rogueMage', 1]] },
  { id: 'cold', kind: 'camp', name: 'Coldfire Camp', x: -118, z: -88, r: 19, enemies: [['thug', 3], ['rogueMage', 2]] },
  { id: 'rook', kind: 'camp', name: 'Rook Hollow', x: 52, z: -128, r: 20, enemies: [['thug', 4], ['rogueMage', 2]] },
  { id: 'ring', kind: 'ruin', name: 'The Fallen Ring', x: 0, z: 14, r: 26 },
  { id: 'choir', kind: 'ruin', name: 'Choir of Stones', x: 196, z: 52, r: 20 },
  { id: 'watch', kind: 'ruin', name: 'Emberwatch', x: -238, z: 40, r: 18 },
];

// lost pages: one small secret per spot, saved when found
export const PAGES = [[-20, 208], [-58, 190], [83, 47], [0, 14], [196, 52], [-238, 40], [160, -66], [190, -140], [-216, -166], [-90, -124], [206, 118], [52, -146]].map(([x, z], i) => ({ id: `p${i + 1}`, x, z }));

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Distance from (x, z) to a chain of points. */
export function distToPath(x, z, pts) {
  let best = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** Ground height on the map. Regions and sites are level at 0, roads are gentle, water sits in carved beds. */
export function heightAt(x, z, halves) {
  let k = 1;
  for (const id in REGIONS) { const r = REGIONS[id], h = halves[id]; k = Math.min(k, smooth(h + 3, h + 42, Math.max(Math.abs(x - r.x), Math.abs(z - r.z)))); }
  for (const s of SITES) k = Math.min(k, smooth(s.r, s.r + 22, Math.hypot(x - s.x, z - s.z)));
  const river = distToPath(x, z, RIVER.pts); let lake = 0, water = smooth(RIVER.w * 0.7, RIVER.w * 0.7 + 26, river);
  for (const l of LAKES) { const d = Math.hypot(x - l.x, z - l.z); water = Math.min(water, smooth(l.r, l.r + 30, d)); lake = Math.max(lake, l.depth * (1 - smooth(l.r * 0.7, l.r, d))); }
  const road = Math.min(...ROADS.map((r) => distToPath(x, z, r.pts))), wild = 5.2 + Math.sin(x * 0.041 + 1.3) * 3.6 + Math.cos(z * 0.037 - 0.6) * 3.4 + Math.sin((x + z) * 0.083) * 1.3 + Math.sin(x * 0.17) * Math.cos(z * 0.15) * 0.6;
  const edge = Math.max(Math.abs(x), Math.abs(z)), border = Math.pow(smooth(258, 330, edge), 1.4) * (34 + Math.sin(x * 0.06) * 8 + Math.cos(z * 0.07) * 8);
  const bed = Math.max(lake, RIVER.depth * (1 - smooth(RIVER.w * 0.28, RIVER.w * 0.55, river)));
  return Math.max(0, wild) * k * water * (0.45 + 0.55 * smooth(4, 26, road)) + border * water - bed;
}
