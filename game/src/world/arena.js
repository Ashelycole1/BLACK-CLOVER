// Chapter 1 greybox arena: Hage at dusk (church, orphanage cottages, well, crates, ruined tower).
// All static props are merged into ONE vertex-coloured mesh (1 draw call) + ground. Colliders go to StaticWorld.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { StaticWorld } from './colliders.js';
import { HAGE_LAYOUT, ARENA_HALF } from '../data/arenas/hage.js';

const _c = new THREE.Color();

function colored(geo, hex) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  _c.setHex(hex);
  const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  return geo;
}

export function buildArena(scene) {
  const world = new StaticWorld(ARENA_HALF);
  const geos = [];

  const block = (p) => {
    const g = new THREE.BoxGeometry(p.w, p.h, p.d);
    if (p.rotY) g.rotateY(p.rotY);
    g.translate(p.x, (p.y || 0) + p.h / 2, p.z);
    geos.push(colored(g, p.color));
    if (p.collide !== false) world.addBox(p.x, p.z, p.w, p.d, p.h, p.y || 0);
  };
  const roof = (p) => { // 4-sided pyramid roof, visual only
    const g = new THREE.ConeGeometry(p.r, p.h, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(p.sx || 1, 1, p.sz || 1);
    g.translate(p.x, p.y + p.h / 2, p.z);
    geos.push(colored(g, p.color));
  };
  const tree = (p) => {
    const trunk = new THREE.CylinderGeometry(0.25, 0.35, 2, 6);
    trunk.translate(p.x, 1, p.z);
    geos.push(colored(trunk, 0x5b3a24));
    const crown = new THREE.ConeGeometry(1.6 * p.s, 3.6 * p.s, 7);
    crown.translate(p.x, 2 + 1.8 * p.s, p.z);
    geos.push(colored(crown, 0x3f6b3a));
    world.addBox(p.x, p.z, 0.7, 0.7, 4);
  };
  const well = (p) => {
    const g = new THREE.CylinderGeometry(1.2, 1.3, 1, 10);
    g.translate(p.x, 0.5, p.z);
    geos.push(colored(g, 0x8a8478));
    world.addBox(p.x, p.z, 2.3, 2.3, 1);
  };
  const patch = (p) => { // flat ground decal (wheat, path), visual only
    const g = new THREE.PlaneGeometry(p.w, p.d);
    g.rotateX(-Math.PI / 2);
    g.translate(p.x, 0.02, p.z);
    geos.push(colored(g, p.color));
  };

  const builders = { block, roof, tree, well, patch };
  for (const item of HAGE_LAYOUT) builders[item.type](item);

  const props = new THREE.Mesh(mergeGeometries(geos, false), new THREE.MeshLambertMaterial({ vertexColors: true }));
  props.matrixAutoUpdate = false;
  props.castShadow = true; props.receiveShadow = true;
  for (const g of geos) g.dispose();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF * 2 + 40, ARENA_HALF * 2 + 40),
    new THREE.MeshLambertMaterial({ color: 0x6f7d4a }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.updateMatrix(); ground.matrixAutoUpdate = false;

  scene.add(ground, props);
  return { world, meshes: [ground, props] };
}
