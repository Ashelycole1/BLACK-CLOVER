// Instanced vegetation: grass tufts (crossed alpha quads) and wheat stalk clusters. 1 draw call each.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX } from './textures.js';
import { applyWind } from './ambience.js';
import { cardLighting } from './foliage.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

function crossedQuads(w, h) {
  const a = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
  const b = a.clone().rotateY(Math.PI / 2);
  const g = new THREE.BufferGeometry();
  const pos = [...a.toNonIndexed().attributes.position.array, ...b.toNonIndexed().attributes.position.array];
  const uv = [...a.toNonIndexed().attributes.uv.array, ...b.toNonIndexed().attributes.uv.array];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  // normals straight up so tufts are lit like the ground, not like vertical cards
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** Dark roots, bright tips. */
function gradient(g) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.fill(p.getY(i) < 0.05 ? 0.5 : 1.25, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Scatter `count` instances, rejecting points for which `blocked(x,z)` is true. */
function scatter(mesh, count, area, blocked, rnd, scaleMin, scaleMax) {
  let n = 0, tries = 0;
  while (n < count && tries < count * 20) {
    tries++;
    const x = area.x + (rnd() - 0.5) * area.w, z = area.z + (rnd() - 0.5) * area.d;
    if (blocked(x, z)) continue;
    const s = scaleMin + rnd() * (scaleMax - scaleMin);
    _e.set(0, rnd() * Math.PI, 0); _q.setFromEuler(_e);
    mesh.setMatrixAt(n++, _m.compose(_p.set(x, 0, z), _q, _s.set(s, s * (0.8 + rnd() * 0.4), s)));
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
}

export function buildVegetation(scene, { grassCount, wheatFields, blocked, rnd, tint = 0xffffff, flowerColors = [], half = 30, frost = false }) {
  // lit like the ground (normals point up), so grass follows sunset, moonlight and shadows
  const card = (map, key, opts) => {
    const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, ...opts });
    applyWind(m, { amp: 0.09, freq: 2.1, mode: 'tuft' });
    return cardLighting(m, key);
  };
  const area = { x: 0, z: 0, w: half * 2 - 1, d: half * 2 - 1 }, c = new THREE.Color();
  const clumped = (x, z) => blocked(x, z) || Math.sin(x * 0.42 + 1) * Math.cos(z * 0.37) + Math.sin((x - z) * 0.21) * 0.6 < rnd() * 1.6 - 1.25; // drifts, not an even sprinkle
  const grass = new THREE.InstancedMesh(gradient(crossedQuads(0.95, 0.5)), card(TEX.blades(), 'grass', { vertexColors: true, color: tint }), grassCount);
  scatter(grass, grassCount, area, clumped, rnd, 0.65, 1.35);
  for (let i = 0; i < grass.count; i++) grass.setColorAt(i, frost ? c.setHSL(0.13 + rnd() * 0.04, 0.16 + rnd() * 0.1, 0.62 + rnd() * 0.16) : c.setHSL(0.21 + rnd() * 0.07, 0.42 + rnd() * 0.14, 0.4 + rnd() * 0.12)); // frost = dry winter stalks
  grass.receiveShadow = true; scene.add(grass);
  const flowers = new THREE.InstancedMesh(crossedQuads(0.6, 0.45), card(TEX.blossoms(), 'flower'), flowerColors.length ? 150 : 1);
  if (flowerColors.length) {
    scatter(flowers, 150, area, (x, z) => blocked(x, z) || Math.sin(x * 0.5) * Math.cos(z * 0.45) < 0.35, rnd, 0.7, 1.2);
    for (let i = 0; i < flowers.count; i++) flowers.setColorAt(i, c.setHex(flowerColors[Math.floor(rnd() * flowerColors.length)]));
    flowers.receiveShadow = true; scene.add(flowers);
  }

  // wheat: thin golden blades with a head, clustered
  const blade = new THREE.ConeGeometry(0.035, 1.1, 3, 1, true).translate(0, 0.55, 0);
  const head = new THREE.ConeGeometry(0.05, 0.22, 3, 1, true).rotateX(Math.PI).translate(0, 1.18, 0); // 3 tris per head: wheat is instanced 460x
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, r = 0.12;
    parts.push(blade.clone().rotateZ(Math.sin(a) * 0.12).translate(Math.cos(a) * r, 0, Math.sin(a) * r));
    parts.push(head.clone().rotateZ(Math.sin(a) * 0.12).translate(Math.cos(a) * r + Math.sin(a) * 0.1, 0, Math.sin(a) * r));
  }
  const geo = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  const wheatMat = new THREE.MeshLambertMaterial({ color: 0xd8b04a });
  const total = wheatFields.reduce((a, f) => a + f.count, 0);
  const wheat = new THREE.InstancedMesh(geo, wheatMat, total);
  let offset = 0;
  for (const f of wheatFields) {
    const sub = { setMatrixAt: (i, m) => wheat.setMatrixAt(offset + i, m), instanceMatrix: wheat.instanceMatrix, count: 0 };
    scatter(sub, f.count, f, () => false, rnd, 0.8, 1.2);
    offset += sub.count;
  }
  wheat.count = offset;
  scene.add(wheat);
  return { grass, wheat };
}
