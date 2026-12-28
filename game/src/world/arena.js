// Builds one region (village, capital, settlement) from its layout: props merged per material, instanced plants, colliders.
// A region keeps its own coordinates and can be placed anywhere on the open-world map (see openWorld.js).
import { addFlames } from './flame.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX } from './textures.js';
import { foliageMaterial } from './foliage.js';
import { placeWonders, buildGlow } from './wonders.js';
import { Kit, house, church, well, tree, bush, rock, fence, lantern, crate, barrel, ruin, chimneyTop, iceCrystal } from './props.js';
import { PIECES, wallRun, roundTower, gatehouse, palisade } from './buildings.js';
import { SKY_PRESETS } from './sky.js';
import { buildVegetation } from './vegetation.js';

const lam = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const MATS = {
  plaster: () => lam({ map: TEX.plaster() }), timber: () => lam({ map: TEX.timber() }), stone: () => lam({ map: TEX.stone() }), planks: () => lam({ map: TEX.planks() }), bark: () => lam({ map: TEX.bark() }),
  roofRed: () => lam({ map: TEX.roofTiles('#b14c32') }), roofBrown: () => lam({ map: TEX.roofTiles('#8a5a3a') }), roofSlate: () => lam({ map: TEX.roofTiles('#5d6577') }), roofTeal: () => lam({ map: TEX.roofTiles('#3f7274') }),
  marble: () => lam({ map: TEX.stone(), color: new THREE.Color(1.5, 1.42, 1.28) }), snow: () => lam({ color: 0xe9f2fb, emissive: 0x18243a }), hay: () => lam({ color: 0xd9b254 }),
  clothRed: () => lam({ color: 0xa83a34, side: THREE.DoubleSide }), clothTeal: () => lam({ color: 0x2f7f82, side: THREE.DoubleSide }), clothCream: () => lam({ color: 0xe8dcc0, side: THREE.DoubleSide }),
  foliage: foliageMaterial, gilt: () => lam({ color: 0xe0a83c, emissive: 0x5a3206 }), glass: () => lam({ color: 0xffd18a, emissive: 0xffa94d, emissiveIntensity: 0.85 }),
  water: () => lam({ color: 0x3f6f8f, emissive: 0x10283a }), metal: () => lam({ color: 0x4a4a52 }), ice: () => lam({ color: 0xbfe6ff, emissive: 0x3a7fae, emissiveIntensity: 0.55, transparent: true, opacity: 0.88 }),
};
const shared = {};
/** One material per key for the whole world (fewer shader programs and state changes). */
export const material = (key) => (shared[key] ??= MATS[key]());

/** Painted-in depth: scenery darkens toward the ground and under overhangs. */
function inkShade(geo) {
  if (geo.attributes.color) return geo;
  const p = geo.attributes.position, n = geo.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.min(1, 0.58 + Math.max(0, p.getY(i)) * 0.24) * (n.getY(i) < -0.4 ? 0.6 : 1);
    col[i * 3] = k * (0.93 + k * 0.07); col[i * 3 + 1] = k * (0.9 + k * 0.1); col[i * 3 + 2] = k; // shade leans cool
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Merge a kit into one mesh per material and add it to `parent`. */
export function flush(kit, parent, mats = {}) {
  const meshes = [];
  for (const [key, geos] of kit.buckets) {
    const mesh = new THREE.Mesh(inkShade(mergeGeometries(geos, false)), mats[key] ?? material(key));
    for (const g of geos) g.dispose();
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); meshes.push(mesh);
  }
  kit.buckets.clear(); return meshes;
}

/** Collision view for something placed at (ox, oz): same API as StaticWorld, in local coordinates. */
export class LocalWorld {
  constructor(world, ox = 0, oz = 0) { this.world = world; this.ox = ox; this.oz = oz; this.boxes = []; this._p = { x: 0, z: 0 }; }
  addBox(x, z, w, d, h, base = 0) { this.world.addBox(x + this.ox, z + this.oz, w, d, h, base); const b = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: base, maxY: base + h }; this.boxes.push(b); return b; }
  resolveCircle(pos, ...rest) { const p = this._p; p.x = pos.x + this.ox; p.z = pos.z + this.oz; const hit = this.world.resolveCircle(p, ...rest); pos.x = p.x - this.ox; pos.z = p.z - this.oz; return hit; }
}

const BOUNDARY = {
  low(k, H) { for (const s of [-1, 1]) { wallRun(k, { x: 0, z: s * H, len: H * 2, h: 1.1, t: 0.9, gate: 7, mat: 'stone', merlon: 0 }); wallRun(k, { x: s * H, z: 0, len: H * 2, h: 1.1, t: 0.9, gate: 9, ry: Math.PI / 2, mat: 'stone', merlon: 0 }); } },
  city(k, H) {
    for (const s of [-1, 1]) { wallRun(k, { x: 0, z: s * H, len: H * 2, h: 6.5, t: 2, gate: s > 0 ? 14.6 : 0 }); wallRun(k, { x: s * H, z: 0, len: H * 2, h: 6.5, t: 2, gate: 14.6, ry: Math.PI / 2 }); gatehouse(k, { x: s * H, z: 0, ry: Math.PI / 2 }); for (const q of [-1, 1]) roundTower(k, { x: s * H, z: q * H, r: 3.6, h: 11 }); }
    gatehouse(k, { x: 0, z: H, cloth: 'clothRed' });
  },
  palisade(k, H) { for (const s of [-1, 1]) { palisade(k, { x1: -H, z1: s * H, x2: H, z2: s * H, gate: s > 0 ? 9 : 0 }); palisade(k, { x1: s * H, z1: -H, x2: s * H, z2: H, gate: 9 }); } },
};

export function buildRegion(parent, world, L, ox = 0, oz = 0) {
  const H = L.half ?? 30, T = { sky: 'dusk', grass: null, leaves: null, frost: false, ...L.theme };
  const group = new THREE.Group(); group.position.set(ox, 0, oz); parent.add(group);
  const local = new LocalWorld(world, ox, oz), kit = new Kit(local);
  let s = 42; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  if (L.church) church(kit, L.church);
  if (L.well) well(kit, L.well);
  for (const [key, fn] of [['houses', house], ['ruins', ruin], ['crates', crate], ['barrels', barrel], ['lanterns', lantern], ['fences', fence], ['trees', tree], ['bushes', bush], ['rocks', rock], ['ice', iceCrystal], ...Object.entries(PIECES)]) for (const o of L[key] || []) fn(kit, o, rnd);
  BOUNDARY[L.boundary ?? 'low'](kit, H - 0.5);
  // extra trees along the inside of the wall, clear of props, lanes and spawn points
  const keep = [L.spawn, ...(L.enemySpawns || [])].filter(Boolean), near = (x, z, p) => local.boxes.some((b) => x > b.minX - p && x < b.maxX + p && z > b.minZ - p && z < b.maxZ + p);
  const inRect = (x, z, r, pad = 0) => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad;
  for (let i = 0, placed = 0; i < 400 && placed < (L.edgeTrees ?? 16); i++) {
    const side = Math.floor(rnd() * 4), u = (rnd() - 0.5) * (H * 2 - 8), e = H - 6 + rnd() * 3, x = side < 2 ? u : (side === 2 ? e : -e), z = side < 2 ? (side ? e : -e) : u;
    if (keep.some((k) => Math.hypot(k.x - x, k.z - z) < 4) || near(x, z, 2.2) || (L.paths || []).some((p) => inRect(x, z, p, 1.4)) || (L.wheat || []).some((f) => inRect(x, z, f, 1))) continue;
    tree(kit, { x, z, s: 0.85 + rnd() * 0.45, kind: rnd() < (T.pines ?? 0.35) ? 'pine' : 'round' }, rnd); placed++;
  }
  const glow = placeWonders(kit, L), mats = T.leaves ? { foliage: foliageMaterial() } : {};
  if (T.leaves) mats.foliage.color.setHex(T.leaves); // frost-tinted foliage
  const meshes = flush(kit, group, mats); addFlames(group, kit.fires);

  const blocked = (x, z) => (L.frostPatches || []).some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.3) || (L.paths || []).some((p) => inRect(x, z, p, 0.3)) || (L.wheat || []).some((f) => inRect(x, z, f, 0.5)) || near(x, z, 0.4);
  buildVegetation(group, { grassCount: (L.grassCount ?? 950) * 4, wheatFields: L.wheat || [], blocked, rnd, tint: T.grass ?? 0xffffff, flowerColors: T.flowers ?? [0xffffff, 0xffd98a, 0xe9a0c8], half: H, frost: T.frost });
  buildGlow(group, glow, SKY_PRESETS[T.sky].runes);
  if (T.frost) { // icy patches on the ground
    const patches = (L.frostPatches || []).map((p) => new THREE.CircleGeometry(p.r, 22).rotateX(-Math.PI / 2).translate(p.x, 0.025, p.z));
    if (patches.length) group.add(new THREE.Mesh(mergeGeometries(patches), new THREE.MeshLambertMaterial({ color: 0xdff4ff, emissive: 0x24506e, transparent: true, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2 })));
  }
  return { group, local, meshes, rnd, layout: L, chimneys: (L.houses || []).map(chimneyTop).filter(Boolean).slice(0, 7) };
}
