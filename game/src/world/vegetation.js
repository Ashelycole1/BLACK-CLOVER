// Instanced vegetation: grass tufts (crossed alpha quads) and wheat stalk clusters. 1 draw call each.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX } from './textures.js';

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

export function buildVegetation(scene, { grassCount, wheatFields, blocked, rnd }) {
  // unlit + tinted to the ground's lit colour: reads as anime grass from every angle (lit cards go black edge-on)
  const grassMat = new THREE.MeshBasicMaterial({ map: TEX.grassTuft(), alphaTest: 0.45, side: THREE.DoubleSide, color: 0xd9c9a0 });
  const grass = new THREE.InstancedMesh(crossedQuads(0.9, 0.6), grassMat, grassCount);
  scatter(grass, grassCount, { x: 0, z: 0, w: 58, d: 58 }, blocked, rnd, 0.7, 1.4);
  scene.add(grass);

  // wheat: thin golden blades with a head, clustered
  const blade = new THREE.ConeGeometry(0.035, 1.1, 3).translate(0, 0.55, 0);
  const head = new THREE.ConeGeometry(0.05, 0.22, 3).rotateX(Math.PI).translate(0, 1.18, 0); // 3 tris per head: wheat is instanced 460x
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
