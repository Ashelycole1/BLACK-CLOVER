// Painted foliage: canopies built from leaf-cluster cards with rounded normals (soft, full crowns instead of faceted blobs),
// used for village trees (merged) and the forest beyond the wall (instanced).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX, worldUV } from './textures.js';
import { applyWind } from './ambience.js';

/** Two-sided cards lit by their stored normal on both faces (default flips it and turns half the leaves black). */
export function cardLighting(m, key) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => `card-${key}`;
  return m;
}

export function foliageMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: TEX.leafClump(), alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
  applyWind(m, { amp: 0.14, freq: 1.2, mode: 'tree', base: 1.6, scale: 0.25 });
  return cardLighting(m, 'foliage');
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _lo = new THREE.Color(), _hi = new THREE.Color();

/** cards = [{x,y,z,size,rot:[x,y,z]}]; normals point away from `centre`; colour runs dark (yLo) to light (yHi). */
function cardsGeometry(cards, centre, lo, hi, yLo, yHi) {
  const pos = [], nor = [], uv = [], col = [];
  _lo.setHex(lo); _hi.setHex(hi);
  for (const c of cards) {
    _q.setFromEuler(_e.set(...c.rot));
    const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => _v.set(a * c.size / 2, b * c.size * (c.flat ?? 1) / 2, 0).applyQuaternion(_q).add(_n.set(c.x, c.y, c.z)).toArray());
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z] = v[i];
      pos.push(x, y, z); uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0);
      _n.set(x - centre[0], (y - centre[1]) * 1.1 + 0.35, z - centre[2]).normalize(); nor.push(_n.x, _n.y, _n.z);
      _c.copy(_lo).lerp(_hi, Math.min(1, Math.max(0, (y - yLo) / (yHi - yLo)))); col.push(_c.r, _c.g, _c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const ROUND = [[0x2f5a2a, 0x9cc65a], [0x35602c, 0xb4cf62], [0x2a5535, 0x86bd66]];
const PINE = [[0x1d4034, 0x5d9668], [0x20462f, 0x6fa562]];

/** Returns { trunk, leaves } geometries at the origin. density 1 = village tree, ~0.5 = distant forest. */
export function treeGeometry(kind, s, rnd, density = 1) {
  const cards = [], wood = [];
  if (kind === 'pine') {
    const H = 6.6 * s, tiers = Math.round(8 * density) + 1;
    wood.push(new THREE.CylinderGeometry(0.07 * s, 0.27 * s, H * 0.9, 6).translate(0, H * 0.45, 0));
    for (let i = 0; i < tiers; i++) {
      const u = 1 - Math.pow(1 - i / (tiers - 1), 1.3), gap = H * 0.76 * (Math.pow(1 - Math.max(0, i - 1) / (tiers - 1), 1.3) - (1 - u)), y = H * (0.2 + u * 0.76), r = (1.75 * (1 - u) + 0.22) * s, n = Math.max(4, Math.round((9 - u * 4) * (0.5 + density / 2)));
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i * 0.7 + rnd() * 0.3; cards.push({ x: Math.sin(a) * r * 0.55, y, z: Math.cos(a) * r * 0.55, size: Math.max(r * 1.35 + 0.3 * s, gap * 1.45), flat: 0.8, rot: [-0.95 + rnd() * 0.2, a, 0] }); }
    }
    const [lo, hi] = PINE[Math.floor(rnd() * PINE.length)];
    return { trunk: worldUV(wood[0].toNonIndexed(), 1), leaves: cardsGeometry(cards, [0, H * 0.35, 0], lo, hi, H * 0.12, H) };
  }
  const lean = (rnd() - 0.5) * 0.5 * s;
  wood.push(new THREE.CylinderGeometry(0.15 * s, 0.36 * s, 2.7 * s, 7).translate(0, 1.35 * s, 0));
  const blobs = [[lean, 3.9, 0, 1.55]];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + rnd(), r = (1.0 + rnd() * 0.35) * s, y = 3.0 + rnd() * 0.9;
    blobs.push([Math.sin(a) * r / s, y, Math.cos(a) * r / s, 0.95 + rnd() * 0.3]);
    wood.push(new THREE.CylinderGeometry(0.05 * s, 0.12 * s, 1.5 * s, 5).translate(0, 0.75 * s, 0).rotateX(0.75).rotateY(a).translate(0, 2.2 * s, 0));
  }
  for (const [bx, by, bz, br] of blobs) {
    const n = Math.round(br * 15 * density);
    for (let i = 0; i < n; i++) {
      const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.399 + rnd() * 0.4, q = Math.sqrt(1 - u * u), r = br * 0.72 * s;
      cards.push({ x: bx * s + Math.cos(a) * q * r, y: by * s + u * r * 0.85, z: bz * s + Math.sin(a) * q * r, size: (1.05 + rnd() * 0.45) * s / Math.sqrt(density), rot: [(rnd() - 0.5) * 1.2 - u * 0.7, rnd() * 6.28, rnd() * 6.28] });
    }
  }
  const [lo, hi] = ROUND[Math.floor(rnd() * ROUND.length)];
  return { trunk: worldUV(mergeGeometries(wood.map((g) => g.toNonIndexed())), 1), leaves: cardsGeometry(cards, [lean * 0.5, 3.3 * s, 0], lo, hi, 2.2 * s, 5.3 * s) };
}

export function bushGeometry(s, rnd) {
  const cards = [];
  for (let i = 0; i < 16; i++) { const a = i * 2.399, r = Math.sqrt(i / 16) * 0.62 * s; cards.push({ x: Math.cos(a) * r, y: (0.62 - r * 0.35) * s, z: Math.sin(a) * r, size: (0.75 + rnd() * 0.35) * s, rot: [(rnd() - 0.5) * 0.9, rnd() * 6.28, rnd() * 0.8] }); }
  return cardsGeometry(cards, [0, 0.1, 0], 0x2c5629, 0x8dbb54, 0, 1.05 * s);
}

/** Forest belt on the hills outside the wall: 2 tree shapes, instanced (4 draw calls). */
export function buildForest(scene, { half, height, rnd, leafMat, barkMat, kinds = ['round', 'pine'], count = 90, avoid = [] }) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const kind of kinds) {
    const t = treeGeometry(kind, 1.25, rnd, 0.45), n = Math.round(count / kinds.length);
    const meshes = [new THREE.InstancedMesh(t.trunk, barkMat, n), new THREE.InstancedMesh(t.leaves, leafMat, n)];
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const a = rnd() * Math.PI * 2, r = half + 6 + Math.pow(rnd(), 1.4) * 62, x = Math.sin(a) * r * 1.12, z = Math.cos(a) * r * 1.12;
      if (Math.max(Math.abs(x), Math.abs(z)) < half + 4 || avoid.some((f) => Math.hypot(x - f.x, z - f.z) < f.r * 1.3)) continue;
      const k = 0.8 + rnd() * 0.8;
      m.compose(p.set(x, height(x, z) - 0.15, z), q.setFromEuler(e.set(0, rnd() * 6.28, 0)), s.set(k, k * (0.9 + rnd() * 0.35), k));
      for (const me of meshes) me.setMatrixAt(i, m);
      i++;
    }
    for (const me of meshes) { me.computeBoundingSphere(); scene.add(me); }
  }
}
