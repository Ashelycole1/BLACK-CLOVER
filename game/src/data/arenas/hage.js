// Chapter 1 arena layout: Hage, Forsaken Realm (STORY_BIBLE.md). Greybox: edit freely, no logic here.
// Units are metres. Origin = village square. -Z = north (church), +X = east (ruined tower).

export const ARENA_HALF = 30;
export const PLAYER_SPAWN = { x: 0, y: 0, z: 6, yaw: Math.PI };

const STONE = 0x9b9488, WALL = 0xd8c9a8, WOOD = 0x7a5232, ROOF_RED = 0x8e3b2f, ROOF_SLATE = 0x4b5563;
const RUIN = 0x7d776c, WHEAT = 0xc9a94a, PATH = 0x9c8a6a, CRATE = 0xa0703f;

export const HAGE_LAYOUT = [
  // village paths and wheat fields
  { type: 'patch', x: 0, z: 0, w: 4, d: 50, color: PATH },
  { type: 'patch', x: 0, z: 2, w: 40, d: 4, color: PATH },
  { type: 'patch', x: -20, z: 18, w: 14, d: 14, color: WHEAT },
  { type: 'patch', x: 20, z: -18, w: 12, d: 10, color: WHEAT },

  // church + bell tower (north)
  { type: 'block', x: 0, z: -17, w: 10, d: 13, h: 6.5, color: WALL },
  { type: 'roof', x: 0, z: -17, r: 7.6, h: 4, y: 6.5, sx: 1, sz: 1.3, color: ROOF_SLATE },
  { type: 'block', x: 0, z: -9.6, w: 2.2, d: 0.6, h: 3.2, color: WOOD, collide: false }, // door
  { type: 'block', x: -7, z: -22, w: 3.4, d: 3.4, h: 12, color: STONE },
  { type: 'roof', x: -7, z: -22, r: 2.8, h: 3, y: 12, color: ROOF_SLATE },

  // orphanage cottages
  { type: 'block', x: -15, z: -6, w: 7, d: 5, h: 3.6, color: WALL },
  { type: 'roof', x: -15, z: -6, r: 5.2, h: 2.4, y: 3.6, sx: 1, sz: 0.75, color: ROOF_RED },
  { type: 'block', x: 14, z: -8, w: 6, d: 5, h: 3.4, color: WALL },
  { type: 'roof', x: 14, z: -8, r: 4.6, h: 2.2, y: 3.4, sz: 0.85, color: ROOF_RED },
  { type: 'block', x: -16, z: 7, w: 5, d: 5, h: 3.2, color: WALL },
  { type: 'roof', x: -16, z: 7, r: 4, h: 2.2, y: 3.2, color: ROOF_RED },

  // village square: well, crates (jumpable platforms), fences
  { type: 'well', x: 5, z: 3 },
  { type: 'block', x: 8, z: 10, w: 1.2, d: 1.2, h: 1.0, color: CRATE },
  { type: 'block', x: 9.3, z: 10, w: 1.2, d: 1.2, h: 1.0, color: CRATE },
  { type: 'block', x: 8.6, z: 10, w: 1.2, d: 1.2, h: 1.0, y: 1.0, color: CRATE },
  { type: 'block', x: -6, z: 12, w: 8, d: 0.25, h: 0.9, color: WOOD },
  { type: 'block', x: -10, z: 15.5, w: 0.25, d: 7, h: 0.9, color: WOOD },
  { type: 'block', x: 3, z: -4, w: 2, d: 1, h: 0.45, color: WOOD }, // bench (step-up height)

  // ruined tower (east): broken walls of different heights, Revchi's hideout later
  { type: 'block', x: 20, z: 16, w: 7, d: 1.2, h: 4.5, color: RUIN },
  { type: 'block', x: 23, z: 19.5, w: 1.2, d: 6, h: 3, color: RUIN },
  { type: 'block', x: 17, z: 20, w: 1.2, d: 4, h: 2, color: RUIN },
  { type: 'block', x: 20, z: 23, w: 5, d: 1.2, h: 1.2, color: RUIN },
  { type: 'block', x: 14, z: 22, w: 2, d: 2, h: 0.4, color: RUIN }, // rubble step
  { type: 'block', x: 15.5, z: 22, w: 2, d: 2, h: 0.8, color: RUIN },

  // low stone boundary wall
  { type: 'block', x: 0, z: -29.5, w: 60, d: 1, h: 1.2, color: STONE },
  { type: 'block', x: 0, z: 29.5, w: 60, d: 1, h: 1.2, color: STONE },
  { type: 'block', x: -29.5, z: 0, w: 1, d: 58, h: 1.2, color: STONE },
  { type: 'block', x: 29.5, z: 0, w: 1, d: 58, h: 1.2, color: STONE },

  // trees
  { type: 'tree', x: -24, z: -20, s: 1.2 }, { type: 'tree', x: -22, z: -12, s: 1 },
  { type: 'tree', x: 24, z: -24, s: 1.1 }, { type: 'tree', x: 25, z: 4, s: 0.9 },
  { type: 'tree', x: -25, z: 25, s: 1.3 }, { type: 'tree', x: 6, z: 24, s: 1 },
  { type: 'tree', x: -8, z: 22, s: 0.9 }, { type: 'tree', x: 12, z: -22, s: 1.1 },
];
