// Village prop builders (our own medieval-fantasy designs, inspired by the anime's rural Forsaken Realm look).
// Each builder pushes geometry into material buckets (merged later = few draw calls) and adds colliders.
import * as THREE from 'three';
import { worldUV } from './textures.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

export class Kit {
  constructor(world) { this.world = world; this.buckets = new Map(); }

  /** Add geometry to a material bucket after placing it (x, y, z, rotY) in the world. */
  put(mat, geo, x = 0, y = 0, z = 0, ry = 0, uvScale = 2) {
    _e.set(0, ry, 0); _q.setFromEuler(_e); _p.set(x, y, z);
    geo.applyMatrix4(_m.compose(_p, _q, _s));
    if (geo.index) geo = geo.toNonIndexed();
    worldUV(geo, uvScale);
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(geo);
    return geo;
  }

  collide(x, z, w, d, h, base = 0) { this.world.addBox(x, z, w, d, h, base); }
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

/** Rotate a local offset (lx, lz) by ry and add to (x, z). */
function at(x, z, ry, lx, lz) { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; }

/** World position of a house's chimney top (for smoke). Mirrors the geometry in house(). */
export function chimneyTop({ x, z, w = 6, d = 5, h = 3.4, ry = 0, chimney = true }) {
  if (chimney === false) return null;
  const rise = Math.tan(0.62) * (d / 2), [px, pz] = at(x, z, ry, w * 0.3, -d * 0.18);
  return [px, h + rise * 0.6 + 0.5 + (rise + 1.2) / 2, pz];
}

/** Timber-framed house with stone footing, gabled tile roof, door, glowing windows, chimney. ry in 90° steps. */
export function house(k, { x, z, w = 6, d = 5, h = 3.4, ry = 0, roof = 'roofRed', chimney = true }) {
  const L = (lx, ly, lz, geo, mat, uv) => { const [px, pz] = at(x, z, ry, lx, lz); k.put(mat, geo, px, ly, pz, ry, uv); };
  // footing + walls
  L(0, 0.25, 0, box(w + 0.2, 0.5, d + 0.2), 'stone', 1.5);
  L(0, h / 2 + 0.25, 0, box(w, h - 0.5, d), 'plaster', 2.5);
  // timber frame: corner posts, mid + top beams, diagonal braces on the long sides
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L(sx * (w / 2 - 0.05), h / 2 + 0.25, sz * (d / 2 - 0.05), box(0.22, h - 0.5, 0.22), 'timber', 1);
  for (const sz of [-1, 1]) {
    L(0, h * 0.55, sz * (d / 2 + 0.02), box(w, 0.18, 0.12), 'timber', 1);
    L(0, h, sz * (d / 2 + 0.02), box(w + 0.1, 0.22, 0.14), 'timber', 1);
    for (const sx of [-1, 1]) {
      const br = box(0.14, h * 0.62, 0.1); br.rotateZ(sx * 0.65);
      L(sx * w * 0.3, h * 0.78, sz * (d / 2 + 0.03), br, 'timber', 1);
    }
  }
  for (const sx of [-1, 1]) L(sx * (w / 2 + 0.02), h * 0.55, 0, box(0.12, 0.18, d), 'timber', 1);
  // gable roof: ridge along local X
  const pitch = 0.62, half = d / 2 + 0.45, rise = Math.tan(pitch) * (d / 2), slab = half / Math.cos(pitch);
  for (const sz of [-1, 1]) {
    const r = box(w + 0.9, 0.14, slab); r.rotateX(-sz * pitch); // outer edge low, ridge high
    L(0, h + rise / 2 + 0.05, sz * (half / 2 - 0.05), r, roof, 2);
  }
  L(0, h + rise + 0.05, 0, box(w + 1, 0.18, 0.3), 'timber', 1); // ridge beam
  // gable triangles (plaster with a timber king post)
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const sx of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }); g.translate(0, 0, -0.06); g.rotateY(Math.PI / 2);
    L(sx * (w / 2), h + 0.0, 0, g, 'plaster', 2.5);
    L(sx * (w / 2 + 0.07), h + rise / 2, 0, box(0.1, rise, 0.16), 'timber', 1);
  }
  // door (front = +Z local) with frame and step
  L(-w * 0.2, 1.35, d / 2 + 0.06, box(1.1, 2.0, 0.1), 'planks', 1.2);
  L(-w * 0.2, 2.4, d / 2 + 0.1, box(1.4, 0.16, 0.14), 'timber', 1);
  L(-w * 0.2, 0.08, d / 2 + 0.45, box(1.4, 0.16, 0.6), 'stone', 1);
  // windows: warm glass, frame, shutters
  const wins = [[w * 0.22, d / 2], [-w * 0.32, -d / 2], [w * 0.25, -d / 2]];
  for (const [wx, wz] of wins) {
    const s = Math.sign(wz);
    L(wx, 1.9, wz + s * 0.05, box(0.8, 0.8, 0.06), 'glass', 1);
    L(wx, 1.9, wz + s * 0.08, box(0.08, 0.86, 0.08), 'timber', 1);
    L(wx, 1.9, wz + s * 0.08, box(0.86, 0.08, 0.08), 'timber', 1);
    for (const sx of [-1, 1]) L(wx + sx * 0.62, 1.9, wz + s * 0.07, box(0.42, 0.9, 0.06), 'planks', 1);
    L(wx, 1.42, wz + s * 0.14, box(1.0, 0.1, 0.22), 'timber', 1);
  }
  if (chimney) L(w * 0.3, h + rise * 0.6 + 0.5, -d * 0.18, box(0.6, rise + 1.2, 0.6), 'stone', 1.5);
  // collider (axis aligned: swap w/d for 90° rotations)
  const turned = Math.abs(Math.sin(ry)) > 0.5;
  k.collide(x, z, turned ? d + 0.3 : w + 0.3, turned ? w + 0.3 : d + 0.3, h + rise);
}

/** Stone church nave + bell tower with a pointed slate spire and a round window. */
export function church(k, { x, z, w = 9, d = 13, h = 6.5, tower = { x: -6.4, z: -4.5, s: 3.4, h: 11 } }) {
  k.put('stone', box(w, h, d), x, h / 2, z, 0, 2);
  for (const sx of [-1, 1]) for (let i = -2; i <= 2; i++) k.put('stone', box(0.6, h * 0.9, 0.7), x + sx * (w / 2 + 0.2), h * 0.45, z + i * d / 5, 0, 1.5); // buttresses
  const pitch = 0.75, half = w / 2 + 0.5, rise = Math.tan(pitch) * (w / 2), slab = half / Math.cos(pitch);
  for (const sx of [-1, 1]) { const r = box(slab, 0.18, d + 0.9); r.rotateZ(-sx * pitch); k.put('roofSlate', r, x + sx * (half / 2 - 0.05), h + rise / 2 + 0.05, z, 0, 2); }
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
  for (const sz of [-1, 1]) { const g = new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false }); g.translate(0, 0, -0.15); k.put('stone', g, x, h, z + sz * d / 2, 0, 2); }
  // front: arched door + rose window
  k.put('planks', box(2.2, 3.2, 0.2), x, 1.6, z + d / 2 + 0.05, 0, 1.2);
  k.put('stone', new THREE.CylinderGeometry(1.1, 1.1, 0.25, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), x, 3.2, z + d / 2 + 0.07, 0, 1);
  k.put('glass', new THREE.CircleGeometry(1.0, 18), x, h + rise * 0.45, z + d / 2 + 0.17, 0, 1);
  for (const sx of [-1, 1]) for (let i = -1; i <= 1; i++) k.put('glass', box(0.12, 1.8, 0.7), x + sx * (w / 2 + 0.02), 3.6, z + i * d / 3.2, 0, 1); // side windows
  // bell tower + spire
  const tx = x + tower.x, tz = z + tower.z;
  k.put('stone', box(tower.s, tower.h, tower.s), tx, tower.h / 2, tz, 0, 2);
  for (const [ox, oz, r] of [[0, tower.s / 2, 0], [0, -tower.s / 2, 0], [tower.s / 2, 0, Math.PI / 2], [-tower.s / 2, 0, Math.PI / 2]]) k.put('glass', box(0.9, 1.6, 0.1), tx + ox, tower.h - 1.6, tz + oz, r, 1);
  const spire = new THREE.ConeGeometry(tower.s * 0.82, 5.5, 4, 1); spire.rotateY(Math.PI / 4);
  k.put('roofSlate', spire, tx, tower.h + 2.75, tz, 0, 1.5);
  k.put('timber', box(0.12, 1.2, 0.12), tx, tower.h + 6, tz, 0, 1);
  k.put('timber', box(0.6, 0.12, 0.12), tx, tower.h + 6.2, tz, 0, 1);
  k.collide(x, z, w + 1, d, h + rise); k.collide(tx, tz, tower.s, tower.s, tower.h + 5);
}

export function well(k, { x, z }) {
  k.put('stone', new THREE.CylinderGeometry(1.15, 1.25, 1.0, 14, 1, true), x, 0.5, z, 0, 1.2);
  k.put('stone', new THREE.TorusGeometry(1.2, 0.14, 6, 18).rotateX(Math.PI / 2), x, 1.0, z, 0, 1);
  k.put('water', new THREE.CircleGeometry(1.05, 16).rotateX(-Math.PI / 2), x, 0.75, z, 0, 2);
  for (const sx of [-1, 1]) k.put('timber', box(0.16, 2.4, 0.16), x + sx * 1.1, 1.2, z, 0, 1);
  k.put('timber', new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6).rotateZ(Math.PI / 2), x, 2.05, z, 0, 1);
  for (const sz of [-1, 1]) { const r = box(2.8, 0.1, 1.2); r.rotateX(-sz * 0.6); k.put('roofRed', r, x, 2.65, z + sz * 0.45, 0, 1.5); }
  k.put('planks', new THREE.CylinderGeometry(0.18, 0.15, 0.3, 8), x + 0.3, 1.4, z, 0, 0.6);
  k.collide(x, z, 2.5, 2.5, 1.0);
}

/** Stylised anime tree: tapered trunk + clustered faceted foliage (vertex-coloured greens). */
export function tree(k, { x, z, s = 1, kind = 'round' }, rnd) {
  const trunk = new THREE.CylinderGeometry(0.2 * s, 0.38 * s, 2.6 * s, 7);
  k.put('bark', trunk, x, 1.3 * s, z, 0, 1);
  if (kind === 'pine') {
    for (let i = 0; i < 4; i++) {
      const c = new THREE.ConeGeometry((1.9 - i * 0.38) * s, 1.8 * s, 8);
      k.put('leaves', tint(c, [0x355f34, 0x2f5530, 0x3c6b3a][i % 3]), x, (2.4 + i * 1.05) * s, z, rnd() * 3, 1);
    }
  } else {
    const blobs = [[0, 3.6, 0, 1.7], [0.9, 3.1, 0.3, 1.2], [-0.8, 3.2, -0.4, 1.25], [0.2, 4.4, -0.2, 1.15], [-0.3, 3.0, 0.9, 1.05]];
    for (const [bx, by, bz, br] of blobs) {
      const g = new THREE.IcosahedronGeometry(br * s, 1);
      jitter(g, 0.12 * s, rnd);
      k.put('leaves', tint(g, [0x4f8a3c, 0x5f9a45, 0x447a34, 0x6aa84d][Math.floor(rnd() * 4)]), x + bx * s, by * s, z + bz * s, 0, 1);
    }
  }
  k.collide(x, z, 0.7 * s, 0.7 * s, 4 * s);
}

export function bush(k, { x, z, s = 1 }, rnd) {
  for (let i = 0; i < 3; i++) {
    const g = new THREE.IcosahedronGeometry((0.5 + rnd() * 0.3) * s, 1); jitter(g, 0.06, rnd);
    k.put('leaves', tint(g, 0x4c8238), x + (rnd() - 0.5) * s, 0.45 * s, z + (rnd() - 0.5) * s, 0, 1);
  }
}

export function rock(k, { x, z, s = 1 }, rnd) {
  const g = new THREE.DodecahedronGeometry(0.6 * s, 0); jitter(g, 0.15 * s, rnd); g.scale(1.3, 0.7, 1);
  k.put('stone', g, x, 0.25 * s, z, rnd() * 3, 1);
  if (s > 0.9) k.collide(x, z, 1.4 * s, 1.2 * s, 0.6 * s);
}

/** Fence run from (x1,z1) to (x2,z2): posts + two rails. */
export function fence(k, { x1, z1, x2, z2 }) {
  const len = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i <= n; i++) { const t = i / n; k.put('timber', box(0.14, 1.1, 0.14), x1 + (x2 - x1) * t, 0.55, z1 + (z2 - z1) * t, 0, 1); }
  for (const y of [0.45, 0.85]) k.put('planks', box(0.06, 0.12, len), (x1 + x2) / 2, y, (z1 + z2) / 2, ry, 1);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  k.collide(cx, cz, Math.abs(x2 - x1) + 0.2, Math.abs(z2 - z1) + 0.2, 0.9);
}

export function lantern(k, { x, z }) {
  k.put('timber', box(0.14, 2.6, 0.14), x, 1.3, z, 0, 1);
  k.put('timber', box(0.6, 0.1, 0.1), x + 0.25, 2.55, z, 0, 1);
  k.put('glass', box(0.3, 0.4, 0.3), x + 0.5, 2.25, z, 0, 1);
  k.put('roofSlate', new THREE.ConeGeometry(0.26, 0.2, 4).rotateY(Math.PI / 4), x + 0.5, 2.55, z, 0, 1);
  k.collide(x, z, 0.3, 0.3, 2.6);
}

export function crate(k, { x, z, y = 0, s = 1.1 }) { k.put('planks', box(s, s, s), x, y + s / 2, z, 0, 1.1); k.collide(x, z, s, s, s, y); }
export function barrel(k, { x, z }) {
  k.put('planks', new THREE.CylinderGeometry(0.4, 0.4, 1.0, 10), x, 0.5, z, 0, 1);
  for (const y of [0.2, 0.8]) k.put('metal', new THREE.TorusGeometry(0.41, 0.03, 4, 12).rotateX(Math.PI / 2), x, y, z, 0, 1);
  k.collide(x, z, 0.8, 0.8, 1.0);
}

/** Heath's ice: a cluster of tall crystals (translucent, glowing). Collides like a rock. */
export function iceCrystal(k, { x, z, s = 1 }, rnd) {
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const h = (1.2 + rnd() * 2.2) * s, r = (0.18 + rnd() * 0.22) * s;
    const g = new THREE.ConeGeometry(r, h, 5, 1);
    g.translate(0, h / 2, 0);
    g.rotateZ((rnd() - 0.5) * 0.9); g.rotateX((rnd() - 0.5) * 0.9);
    k.put('ice', g, x + (rnd() - 0.5) * 0.8 * s, 0, z + (rnd() - 0.5) * 0.8 * s, rnd() * 3, 1);
  }
  k.collide(x, z, 1.2 * s, 1.2 * s, 2 * s);
}

/** Broken stone wall segment (ruined tower east of Hage). */
export function ruin(k, { x, z, w, d, h }, rnd) {
  const g = box(w, h, d);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) - rnd() * h * 0.35); // jagged top
  g.computeVertexNormals();
  k.put('stone', g, x, h / 2, z, 0, 1.5);
  k.collide(x, z, w, d, h * 0.85);
}

function jitter(g, amt, rnd) {
  const p = g.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) { // keep shared vertices welded
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, [(rnd() - 0.5) * amt, (rnd() - 0.5) * amt, (rnd() - 0.5) * amt]);
    const [a, b, c] = map.get(key);
    p.setXYZ(i, p.getX(i) + a, p.getY(i) + b, p.getZ(i) + c);
  }
  g.computeVertexNormals();
}

function tint(g, hex) {
  if (g.index) g = g.toNonIndexed();
  const c = new THREE.Color(hex), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) { const v = 0.85 + Math.random() * 0.3; for (let k = 0; k < 3 && i + k < n; k++) { arr[(i + k) * 3] = c.r * v; arr[(i + k) * 3 + 1] = c.g * v; arr[(i + k) * 3 + 2] = c.b * v; } }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
