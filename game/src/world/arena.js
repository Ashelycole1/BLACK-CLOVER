// Builds the Chapter 1 arena (Hage) from data/arenas/hage.js: textured village props merged per material
// (about 12 draw calls), instanced grass + wheat, painted ground, sky dome + mountains. Colliders -> StaticWorld.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { StaticWorld } from './colliders.js';
import { HAGE_LAYOUT, ARENA_HALF } from '../data/arenas/hage.js';
import { TEX, worldUV } from './textures.js';
import { Kit, house, church, well, tree, bush, rock, fence, lantern, crate, barrel, ruin, chimneyTop } from './props.js';
import { applyWind } from './ambience.js';
import { buildSky } from './sky.js';
import { buildVegetation } from './vegetation.js';

function materials() {
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  return {
    plaster: lam({ map: TEX.plaster() }),
    timber: lam({ map: TEX.timber() }),
    roofRed: lam({ map: TEX.roofTiles('#b14c32') }),
    roofBrown: lam({ map: TEX.roofTiles('#8a5a3a') }),
    roofSlate: lam({ map: TEX.roofTiles('#5d6577') }),
    stone: lam({ map: TEX.stone() }),
    planks: lam({ map: TEX.planks() }),
    bark: lam({ map: TEX.bark() }),
    leaves: new THREE.MeshToonMaterial({ vertexColors: true }),
    glass: lam({ color: 0xffd18a, emissive: 0xffa94d, emissiveIntensity: 0.85 }),
    water: lam({ color: 0x3f6f8f, emissive: 0x10283a }),
    metal: lam({ color: 0x4a4a52 }),
  };
}

export function buildArena(scene, sunDir) {
  const world = new StaticWorld(ARENA_HALF);
  const kit = new Kit(world);
  const L = HAGE_LAYOUT;
  let s = 42; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  church(kit, L.church);
  for (const h of L.houses) house(kit, h);
  well(kit, L.well);
  for (const r of L.ruins) ruin(kit, r, rnd);
  for (const c of L.crates) crate(kit, c);
  for (const b of L.barrels) barrel(kit, b);
  for (const l of L.lanterns) lantern(kit, l);
  for (const f of L.fences) fence(kit, f);
  for (const t of L.trees) tree(kit, t, rnd);
  for (const b of L.bushes) bush(kit, b, rnd);
  for (const r of L.rocks) rock(kit, r, rnd);
  // low boundary wall
  for (const [x, z, w, d] of [[0, -29.5, 60, 1], [0, 29.5, 60, 1], [-29.5, 0, 1, 58], [29.5, 0, 1, 58]]) {
    kit.put('stone', new THREE.BoxGeometry(w, 1.1, d), x, 0.55, z, 0, 1.5); kit.collide(x, z, w, d, 1.1);
  }

  const mats = materials();
  const meshes = [];
  for (const [key, geos] of kit.buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geos, false), mats[key]);
    for (const g of geos) g.dispose();
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh); meshes.push(mesh);
  }

  // ground: grass with dirt/cobble paths painted on top, subtle colour variation
  const ground = new THREE.PlaneGeometry(ARENA_HALF * 2 + 60, ARENA_HALF * 2 + 60, 30, 30).rotateX(-Math.PI / 2);
  worldUV(ground, 6);
  const groundMesh = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ map: TEX.grass() }));
  groundMesh.receiveShadow = true;
  const pathGeos = L.paths.map((p) => worldUV(new THREE.PlaneGeometry(p.w, p.d).rotateX(-Math.PI / 2).translate(p.x, 0.02, p.z), 3));
  const paths = new THREE.Mesh(mergeGeometries(pathGeos), new THREE.MeshLambertMaterial({ map: TEX.cobble(), polygonOffset: true, polygonOffsetFactor: -1 }));
  const fieldGeos = L.wheat.map((f) => worldUV(new THREE.PlaneGeometry(f.w + 1, f.d + 1).rotateX(-Math.PI / 2).translate(f.x, 0.015, f.z), 4));
  const fields = new THREE.Mesh(mergeGeometries(fieldGeos), new THREE.MeshLambertMaterial({ map: TEX.dirt(), polygonOffset: true, polygonOffsetFactor: -1 }));
  scene.add(groundMesh, paths, fields);

  // vegetation, avoiding paths, fields and props
  const inRect = (x, z, r, pad = 0) => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad;
  const blocked = (x, z) => L.paths.some((p) => inRect(x, z, p, 0.3)) || L.wheat.some((f) => inRect(x, z, f, 0.5))
    || world.boxes.some((b) => x > b.minX - 0.4 && x < b.maxX + 0.4 && z > b.minZ - 0.4 && z < b.maxZ + 0.4);
  const veg = buildVegetation(scene, { grassCount: 700, wheatFields: L.wheat, blocked, rnd });
  applyWind(veg.grass.material, { amp: 0.09, freq: 2.1, mode: 'tuft' });
  applyWind(veg.wheat.material, { amp: 0.12, freq: 1.7, mode: 'tuft', scale: 0.2 });
  applyWind(mats.leaves, { amp: 0.12, freq: 1.3, mode: 'tree', base: 2.0, scale: 0.3 });

  const sky = buildSky(scene, 'dusk', sunDir);
  const chimneys = L.houses.map(chimneyTop).filter(Boolean);
  return { world, meshes, mats, sky, chimneys };
}
