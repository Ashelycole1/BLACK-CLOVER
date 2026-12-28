// The whole map around one "home" region. Missions build only their home; exploring adds the other regions (expand()).
// Wild country (forest, shrines, camps, ruins) is built in tiles and hidden by distance, so cost stays flat as you travel.
import * as THREE from 'three';
import { StaticWorld } from './colliders.js';
import { buildRegion, LocalWorld, flush, material } from './arena.js';
import { Ground } from './ground.js';
import { Kit } from './props.js';
import { addFlames } from './flame.js';
import { tent, campfire, watchtower, palisade, bridge } from './buildings.js';
import { treeGeometry } from './foliage.js';
import { buildSkyline } from './wonders.js';
import { buildSky, SKY_PRESETS } from './sky.js';
import { dressArena } from './assetDresser.js';
import { ARENAS } from '../data/arenas/index.js';
import { WORLD, REGIONS, ROADS, RIVER, LAKES, SITES, distToPath } from '../data/world.js';

const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const LAYOUTS = Object.fromEntries(Object.entries(REGIONS).map(([id, r]) => [id, ARENAS[r.arena]])), HALVES = Object.fromEntries(Object.keys(REGIONS).map((id) => [id, LAYOUTS[id].half]));
const TILE = 75, SEE = 122;

export class OpenWorld {
  constructor(scene, sunDir, arenaId) {
    this.scene = scene; this.home = Object.keys(REGIONS).find((id) => REGIONS[id].arena === arenaId); const o = REGIONS[this.home], L = this.layout = LAYOUTS[this.home];
    this.ox = -o.x; this.oz = -o.z; this.regions = {}; this.tiles = []; this.explored = false;
    this.world = new StaticWorld(L.half - 0.6);
    this.ground = new Ground(scene, this.world, { halves: HALVES, home: this.home, layouts: LAYOUTS });
    this.add(this.home);
    const T = L.theme, P = SKY_PRESETS[T.sky];
    this.horizon = new THREE.Group(); scene.add(this.horizon); this.sky = buildSky(this.horizon, T.sky, sunDir);
    this.isles = buildSkyline(this.horizon, { haze: P.horizon, rock: P.rock, glow: P.runes, sunDir, rnd: rng(77) }).isles;
    this.wilds(); this.sites(); this.track(0, 0);
  }

  /** Map -> scene and back. */
  toScene(x, z) { return [x + this.ox, z + this.oz]; }
  toMap(x, z) { return [x - this.ox, z - this.oz]; }

  add(id) {
    const r = REGIONS[id], L = LAYOUTS[id], x = r.x + this.ox, z = r.z + this.oz, b = this.regions[id] = buildRegion(this.scene, this.world, L, x, z);
    b.x = x; b.z = z; this.ground.focus(id, L, b.local.boxes); this.scene.updateMatrixWorld();
    return b;
  }

  /** Imported CC0 props for the home region. */
  dress(id = this.home) { const b = this.regions[id]; return dressArena(b.group, b.local, rng(99), b.layout.landmarks || [], b.layout); }

  /** Open every gate: build the remaining regions one per frame and let the player walk the whole map. */
  async expand(onStep) {
    if (this.explored) return; this.explored = true;
    const rest = Object.keys(REGIONS).filter((id) => !this.regions[id]);
    for (const [i, id] of rest.entries()) { onStep?.(i / rest.length, REGIONS[id].title); await new Promise((r) => setTimeout(r, 30)); this.add(id); if (LAYOUTS[id].dress !== false) await this.dress(id); }
    this.world.halfSize = WORLD.half - 14; this.world.cx = this.ox; this.world.cz = this.oz; onStep?.(1, '');
  }

  /** Forest tiles: denser away from roads, pine toward the snow. Trunks near the ground block movement. */
  wilds() {
    const rnd = rng(4242), leaf = material('foliage'), frost = leaf.clone(); frost.onBeforeCompile = leaf.onBeforeCompile; frost.customProgramCacheKey = leaf.customProgramCacheKey; frost.color.setHex(0xc4d6e2);
    const shapes = { round: treeGeometry('round', 1.2, rnd, 0.42), pine: treeGeometry('pine', 1.25, rnd, 0.5) }, bark = new THREE.MeshLambertMaterial({ map: material('bark').map });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), n = (WORLD.half * 2) / TILE;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * TILE - WORLD.half, cz = (j + 0.5) * TILE - WORLD.half, cold = Math.hypot(cx - REGIONS.snow.x, cz - REGIONS.snow.z), kind = cold < 170 || (i * 5 + j * 3) % 4 === 0 ? 'pine' : 'round', spots = [];
      for (let t = 0; t < 190 && spots.length < 34; t++) {
        const x = cx + (rnd() - 0.5) * TILE, z = cz + (rnd() - 0.5) * TILE;
        if (Math.sin(x * 0.05 + 2) * Math.cos(z * 0.043) + Math.sin((x - z) * 0.031) * 0.6 < rnd() * 1.5 - 0.95) continue; // groves and clearings
        if (Object.entries(REGIONS).some(([id, r]) => Math.max(Math.abs(x - r.x), Math.abs(z - r.z)) < HALVES[id] + 5) || SITES.some((k) => Math.hypot(x - k.x, z - k.z) < k.r) || LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.r + 3)
          || distToPath(x, z, RIVER.pts) < RIVER.w * 0.7 || ROADS.some((r) => distToPath(x, z, r.pts) < r.w + 2.2) || spots.some((k) => Math.hypot(k[0] - x, k[1] - z) < 3.2)) continue;
        spots.push([x, z]);
      }
      if (!spots.length) continue;
      const tile = new THREE.Group(); tile.position.set(this.ox, 0, this.oz);
      const meshes = [new THREE.InstancedMesh(shapes[kind].trunk, bark, spots.length), new THREE.InstancedMesh(shapes[kind].leaves, cold < 125 ? frost : leaf, spots.length)];
      spots.forEach(([x, z], c) => { const k = 0.8 + rnd() * 0.75, y = this.ground.at(x, z); m.compose(p.set(x, y - 0.12, z), q.setFromEuler(e.set(0, rnd() * 6.28, 0)), s.set(k, k * (0.9 + rnd() * 0.35), k)); for (const me of meshes) me.setMatrixAt(c, m); this.world.addBox(x + this.ox, z + this.oz, 0.7, 0.7, 4, y); });
      for (const me of meshes) { me.computeBoundingSphere(); tile.add(me); }
      this.scene.add(tile); this.tiles.push({ g: tile, x: cx + this.ox, z: cz + this.oz, r: TILE * 0.7 });
    }
  }

  /** Shrines, camps, ruins and the bridge: one merged kit per site. */
  sites() {
    const rnd = rng(909), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const BUILD = {
      crossing: (k) => { bridge(k, { x: 0, z: 0, len: 18, w: 6 }); },
      shrine: (k) => {
        for (let i = 0; i < 3; i++) k.put('stone', new THREE.CylinderGeometry(3.6 - i * 0.8, 3.8 - i * 0.8, 0.22, 10), 0, 0.11 + i * 0.22, 0, 0, 1.6);
        for (const s of [-1, 1]) { k.put('stone', box(0.7, 4.2, 0.7).rotateZ(s * -0.06), s * 1.7, 2.6, 0, 0, 1.4); k.collide(s * 1.7, 0, 0.8, 0.8, 4); }
        k.put('stone', new THREE.TorusGeometry(1.75, 0.3, 5, 14, Math.PI * 0.86).rotateZ(0.3), 0, 4.5, 0, 0, 1.4); k.put('gilt', new THREE.OctahedronGeometry(0.42).scale(1, 1.7, 1), 0, 2.6, 0, 0.4, 1); k.put('gilt', new THREE.TorusGeometry(0.75, 0.06, 5, 24), 0, 2.6, 0, 0.3, 1);
      },
      camp: (k) => {
        campfire(k, { x: 0, z: 0 }); for (let i = 0; i < 3; i++) { const a = i * 1.9 + 0.5; tent(k, { x: Math.sin(a) * 9.5, z: Math.cos(a) * 9.5, ry: (i % 2) * Math.PI / 2, cloth: i % 2 ? 'clothRed' : 'clothCream' }); }
        watchtower(k, { x: -10, z: -10, h: 5.5 }); palisade(k, { x1: -13, z1: -14, x2: 13, z2: -14 }); palisade(k, { x1: 14, z1: -13, x2: 14, z2: 6 });
        for (let i = 0; i < 5; i++) { const x = 5 + (i % 3) * 1.2, z = -8 + Math.floor(i / 3) * 1.2; k.put('planks', box(1, 1, 1), x, 0.5, z, i, 1.1); k.collide(x, z, 1, 1, 1); }
      },
      ruin: (k, s) => {
        const n = 9; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, R = s.r * 0.62, h = 1.6 + ((i * 37) % 11) * 0.42, x = Math.sin(a) * R, z = Math.cos(a) * R; k.put('stone', new THREE.CylinderGeometry(0.55, 0.75, h, 8).rotateZ((rnd() - 0.5) * 0.16), x, h / 2, z, a, 1.5); if (i % 2) k.put('stone', new THREE.CylinderGeometry(0.95, 0.7, 0.4, 8), x, h, z, a, 1.2); k.collide(x, z, 1.3, 1.3, h); }
        if (s.id === 'ring') { k.put('stone', new THREE.TorusGeometry(11, 1.5, 6, 30, Math.PI * 1.25).rotateZ(-0.35).rotateX(0.18), 0, 5, -3, 0.35, 2.4); k.put('gilt', new THREE.TorusGeometry(11, 0.2, 5, 40, Math.PI * 1.25).rotateZ(-0.35).rotateX(0.18), 0, 5, -1.4, 0.35, 1); k.collide(-10, -1, 3, 4, 6); }
        else if (s.id === 'watch') { for (let i = 0; i < 9; i++) { const a = i * 0.55, h = 9 - i * 0.75; k.put('stone', box(2.6, h, 1.2), Math.sin(a) * 4, h / 2, Math.cos(a) * 4, a, 1.6); k.collide(Math.sin(a) * 4, Math.cos(a) * 4, 1.8, 1.8, h); } k.put('glass', new THREE.IcosahedronGeometry(0.7, 0), 0, 3, 0, 0, 1); }
        else for (let i = 0; i < 5; i++) { const h = 4 + i * 1.1; k.put('stone', box(1.6, h, 0.9).rotateZ(0.05 * (i - 2)), (i - 2) * 2.7, h / 2, -2 - Math.abs(i - 2) * 0.8, 0, 1.6); k.collide((i - 2) * 2.7, -2 - Math.abs(i - 2) * 0.8, 1.6, 1, h); }
      },
    };
    for (const s of SITES) { const g = new THREE.Group(), [x, z] = this.toScene(s.x, s.z); g.position.set(x, 0, z); const k = new Kit(new LocalWorld(this.world, x, z)); BUILD[s.kind](k, s); flush(k, g); addFlames(g, k.fires); this.scene.add(g); this.tiles.push({ g, x, z, r: s.r }); }
  }

  /** Call as the player moves: hides far tiles, keeps the horizon centred, sharpens the nearest region's ground. */
  track(x, z) {
    const see = this.explored ? SEE : 62; // missions stay inside their region: only the nearest ring of forest shows over the walls
    for (const t of this.tiles) t.g.visible = Math.hypot(t.x - x, t.z - z) < see + t.r;
    let best = null, bd = 1e9;
    for (const id in this.regions) { const b = this.regions[id], d = Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) - b.layout.half; b.group.visible = d < SEE; if (d < bd) { bd = d; best = id; } }
    if (best && bd < 60) this.ground.focus(best, LAYOUTS[best], this.regions[best].local.boxes);
    this.horizon.position.set(x, 0, z);
    return bd < 6 ? best : null;
  }
}
