// Region-specific buildings (all our own designs): the walled capital, the snowbound settlement, farm and market pieces.
// Same contract as props.js: geometry goes into Kit buckets, colliders are axis aligned, ry in 90 degree steps.
import * as THREE from 'three';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const at = (x, z, ry, lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
const placer = (k, x, z, ry) => (lx, y, lz, geo, mat, uv = 2) => { const [px, pz] = at(x, z, ry, lx, lz); k.put(mat, geo, px, y, pz, ry, uv); };
const solid = (k, x, z, w, d, h, ry) => { const t = Math.abs(Math.sin(ry)) > 0.5; k.collide(x, z, t ? d : w, t ? w : d, h); };

/** Two sloped slabs, ridge along local X. */
function gable(L, y, w, d, pitch, mat, over = 0.4) {
  const half = d / 2 + over, slab = half / Math.cos(pitch), rise = Math.tan(pitch) * (d / 2);
  for (const s of [-1, 1]) L(0, y + rise / 2 - Math.tan(pitch) * over * 0.5 + 0.06, s * half / 2, box(w + 0.7, 0.16, slab).rotateX(s * pitch), mat, 2);
  L(0, y + rise + 0.06, 0, box(w + 0.8, 0.2, 0.26), 'timber', 1);
  return rise;
}
function gableEnds(L, y, w, d, rise, mat) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const e of [-1, 1]) L(e * (w / 2 - 0.08), y, 0, new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08).rotateY(Math.PI / 2), mat, 2.5);
}

/** Capital: tall narrow townhouse. Arcaded stone ground floor, jettied upper floors, steep slate roof with a dormer. */
export function townhouse(k, { x, z, w = 6, d = 6, floors = 3, ry = 0, roof = 'roofSlate' }) {
  const L = placer(k, x, z, ry), g = 3.4, f = 2.7;
  L(0, g / 2, 0, box(w, g, d), 'marble', 2.4);
  for (const i of [-1, 0, 1]) L(i * w * 0.31, 1.45, d / 2 + 0.03, box(w * 0.2, 2.5, 0.12), i ? 'glass' : 'planks', 1.4);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) L(i * w * 0.31, g / 2, d / 2 + 0.16, box(0.34, g, 0.34), 'marble', 1);
  L(0, g + 0.1, 0, box(w + 0.7, 0.28, d + 0.7), 'marble', 1.5);
  for (let i = 1; i < floors; i++) {
    const y = g + 0.2 + (i - 0.5) * f, o = 0.3;
    L(0, y, 0, box(w + o, f, d + o), 'plaster', 2.5);
    for (const s of [-1, 1]) {
      for (const j of [-1, 0, 1]) { L(j * w * 0.3, y + 0.05, s * (d + o) / 2, box(0.85, 1.45, 0.12), 'glass', 1); L(j * w * 0.3, y - 0.78, s * ((d + o) / 2 + 0.1), box(1.15, 0.14, 0.34), 'marble', 1); }
      L(0, y + f / 2, s * (d + o) / 2, box(w + o + 0.2, 0.18, 0.2), 'timber', 1);
    }
  }
  const top = g + 0.2 + (floors - 1) * f, rise = gable(L, top, w + 0.3, d + 0.3, 0.98, roof);
  gableEnds(L, top, w + 0.3, d + 0.3, rise, 'plaster');
  L(w * 0.18, top + rise * 0.42, d * 0.3, box(1.2, 1.5, 1.4), 'plaster', 2); L(w * 0.18, top + rise * 0.42, d * 0.3 + 0.72, box(0.7, 0.9, 0.08), 'glass', 1);
  L(w * 0.18, top + rise * 0.42 + 1.05, d * 0.3 + 0.1, cyl(0.05, 1.15, 0.9, 4).rotateY(Math.PI / 4), roof, 1.4);
  L(-w * 0.34, top + rise * 0.75, 0, box(0.6, rise * 1.1, 0.8), 'stone', 1.5);
  solid(k, x, z, w + 0.4, d + 0.4, top + rise, ry);
}

/** Round tower with a flared crown, slit windows and a tall cone. */
export function roundTower(k, { x, z, r = 3, h = 11, roof = 'roofSlate', mat = 'marble', cone = true }) {
  k.put(mat, cyl(r, r * 1.12, h, 14), x, h / 2, z, 0, 2.4); k.put(mat, cyl(r * 1.22, r, 1, 14), x, h + 0.4, z, 0, 2); k.put(mat, cyl(r * 1.22, r * 1.22, 0.9, 14, 1, true), x, h + 1.3, z, 0, 2);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.put('glass', box(0.4, 1.4, 0.2), x + Math.sin(a) * r * 1.02, h * 0.72, z + Math.cos(a) * r * 1.02, a, 1); }
  if (cone) { k.put(roof, cyl(0.05, r * 1.42, r * 2.3, 14), x, h + 1.7 + r * 1.15, z, 0, 2); k.put('gilt', new THREE.OctahedronGeometry(0.34).scale(1, 2, 1), x, h + 2.1 + r * 2.3, z, 0, 1); }
  k.collide(x, z, r * 2, r * 2, h);
}

/** Straight wall along X (ry 0) or Z (ry 90) with battlements and a walk. Leaves a gap of `gate` metres in the middle. */
export function wallRun(k, { x, z, len, h = 5.5, t = 1.6, ry = 0, gate = 0, mat = 'marble', merlon = 0.9 }) {
  for (const s of gate ? [-1, 1] : [0]) {
    const l = gate ? (len - gate) / 2 : len, o = s * (gate + l) / 2, [cx, cz] = at(x, z, ry, o, 0), L = placer(k, cx, cz, ry);
    L(0, h / 2, 0, box(l, h, t), mat, 2.4); L(0, 0.35, 0, box(l, 0.7, t + 0.5), 'stone', 1.6);
    if (merlon) { L(0, h + 0.1, 0, box(l, 0.24, t + 0.5), mat, 1.5); const n = Math.floor(l / 2.4); for (let i = 0; i < n; i++) L((i - (n - 1) / 2) * 2.4, h + 0.2 + merlon / 2, t / 2, box(1.2, merlon, 0.4), mat, 1.5); }
    solid(k, cx, cz, l, t, h, ry);
  }
}

/** Gatehouse spanning a gate gap: two square towers, arch and long banners. */
export function gatehouse(k, { x, z, ry = 0, gap = 8, h = 9, cloth = 'clothTeal' }) {
  const L = placer(k, x, z, ry);
  for (const s of [-1, 1]) {
    const o = s * (gap / 2 + 1.7), [cx, cz] = at(x, z, ry, o, 0);
    L(o, h / 2, 0, box(3.4, h, 3.8), 'marble', 2.4); L(o, h + 0.3, 0, box(4, 0.6, 4.4), 'marble', 2); L(o, h + 2.3, 0, cyl(0.05, 3, 3.6, 4).rotateY(Math.PI / 4), 'roofSlate', 2);
    for (const f of [-1, 1]) { L(o, h * 0.56, f * 1.96, box(1.3, 4.4, 0.06), cloth, 2); L(o, h * 0.56 + 0.4, f * 2.0, new THREE.TorusGeometry(0.42, 0.06, 5, 16), 'gilt', 1); L(o, h * 0.88, f * 1.95, box(0.6, 1, 0.1), 'glass', 1); }
    solid(k, cx, cz, 3.4, 3.8, h, ry);
  }
  L(0, h - 1.5, 0, box(gap, 2.2, 2.6), 'marble', 2.4);
  L(0, h - 2.6, 0, new THREE.TorusGeometry(gap / 2 - 0.3, 0.45, 5, 18, Math.PI).scale(1, 0.55, 3.4).translate(0, -1.4, 0), 'marble', 1.6);
  L(0, h - 0.2, 0, box(gap, 0.5, 3), 'marble', 1.5);
}

/** Tiered stone seating facing local +Z, with a canopy and pennants. */
export function grandstand(k, { x, z, w = 24, ry = 0, tiers = 4, canopy = 'clothTeal' }) {
  const L = placer(k, x, z, ry), D = tiers * 1.7;
  for (let i = 0; i < tiers; i++) { L(0, (i + 1) * 0.45, D / 2 - (i + 0.5) * 1.7, box(w, (i + 1) * 0.9, 1.7), 'marble', 2.2); L(0, (i + 1) * 0.9 + 0.05, D / 2 - i * 1.7 - 0.35, box(w - 0.4, 0.1, 0.6), 'planks', 1.4); }
  const n = Math.round(w / 4.8);
  for (let i = 0; i <= n; i++) { const lx = (i / n - 0.5) * (w - 0.6); L(lx, 3.6, -D / 2 + 0.3, box(0.24, 7.2, 0.24), 'timber', 1); L(lx, 3.0 + tiers * 0.2, D * 0.12, box(0.16, 6.0, 0.16), 'timber', 1); L(lx + 0.5, 7.7, -D / 2 + 0.3, box(1, 0.6, 0.04), i % 2 ? 'clothRed' : canopy, 1); }
  for (let i = 0; i < n; i++) L(((i + 0.5) / n - 0.5) * (w - 0.6), 6.6, -D * 0.19, box((w - 0.6) / n, 0.07, D * 0.68).rotateX(0.14), i % 2 ? 'clothCream' : canopy, 2);
  solid(k, x, z, w, D, 3.6, ry);
}

/** The citadel closing the capital's main street: stepped base, buttressed hall, one off-centre great tower. */
export function citadel(k, { x, z, s = 1 }) {
  const p = (m, g, dx, y, dz, uv = 3) => k.put(m, g.scale(s, s, s), x + dx * s, y * s, z + dz * s, 0, uv);
  p('marble', box(30, 2, 12), 0, 1, 0); p('marble', box(22, 9, 9), 0, 6.5, 0);
  for (let i = 0; i < 6; i++) { p('marble', box(1.1, 11, 1.4), -10 + i * 4, 6, 4.9); if (i < 5) { p('glass', box(1.1, 5, 0.14), -8 + i * 4, 6.6, 4.56, 1.2); p('gilt', box(1.5, 0.18, 0.3), -8 + i * 4, 9.4, 4.6, 1); } }
  for (const q of [-1, 1]) p('roofSlate', box(24, 0.25, 7.4).rotateX(q * 0.9), 0, 13.3, q * 2.5);
  p('marble', cyl(3.4, 4, 25, 8), 8.4, 12.5, -1.2); p('marble', cyl(4.4, 3.4, 1.6, 8), 8.4, 25.6, -1.2); p('roofSlate', cyl(0.05, 4.7, 9.5, 8), 8.4, 31, -1.2); p('gilt', new THREE.OctahedronGeometry(0.8).scale(1, 2.2, 1), 8.4, 36.6, -1.2, 1);
  p('gilt', new THREE.TorusGeometry(2.1, 0.16, 6, 28), 8.4, 20.5, 2.5, 1); p('glass', new THREE.CircleGeometry(1.95, 24), 8.4, 20.5, 2.45, 1.4);
  p('marble', cyl(2.2, 2.6, 15, 8), -12, 7.5, 1); p('roofSlate', cyl(0.05, 3, 6, 8), -12, 18, 1); p('planks', box(3.4, 5, 0.3), 0, 4.4, 5.6, 1.4);
  for (let i = 0; i < 4; i++) p('marble', box(12 - i, 0.5, 1.2), 0, 1.75 - i * 0.5, 6.6 + i * 1.1, 2);
  k.collide(x, z, 30 * s, 12 * s, 16 * s);
}

/** Snow country: long log cabin, roof almost to the ground, thick snow cap, crossed bargeboards. */
export function cabin(k, { x, z, w = 7, d = 5.4, ry = 0, h = 2.3 }) {
  const L = placer(k, x, z, ry), n = 6;
  L(0, 0.3, 0, box(w + 0.5, 0.6, d + 0.5), 'stone', 1.5);
  for (let i = 0; i < n; i++) { const y = 0.6 + (i + 0.5) * (h - 0.4) / n; for (const s of [-1, 1]) { L(0, y, s * (d / 2 - 0.1), cyl(0.2, 0.2, w + 0.7, 6).rotateZ(Math.PI / 2), 'bark', 1.2); L(s * (w / 2 - 0.1), y + 0.05, 0, cyl(0.2, 0.2, d + 0.7, 6).rotateX(Math.PI / 2), 'bark', 1.2); } }
  L(0, h / 2 + 0.4, 0, box(w - 0.3, h, d - 0.3), 'planks', 1.5);
  const rise = gable(L, h, w, d, 0.95, 'planks', 0.95);
  for (const s of [-1, 1]) { const half = d / 2 + 0.6; L(0, h + rise / 2 + 0.24, s * half / 2, box(w + 0.4, 0.34, half / Math.cos(0.95)).rotateX(s * 0.95), 'snow', 2); }
  gableEnds(L, h, w, d, rise, 'planks');
  for (const e of [-1, 1]) for (const s of [-1, 1]) L(e * (w / 2 + 0.4), h + rise * 0.62, s * d * 0.12, box(0.14, rise * 1.25, 0.24).rotateX(-s * 0.62), 'timber', 1);
  L(-w * 0.22, 1.5, d / 2 + 0.12, box(1.1, 1.9, 0.12), 'planks', 1); L(w * 0.2, 1.6, d / 2 + 0.12, box(1.2, 0.8, 0.1), 'glass', 1); L(w / 2 + 0.1, h + 0.7, 0, box(0.1, 0.9, 0.9), 'glass', 1);
  L(w * 0.26, h + rise * 0.95, -d * 0.1, box(0.8, rise * 1.1, 0.8), 'stone', 1.5); L(w * 0.26, h + rise * 1.52, -d * 0.1, box(1, 0.2, 1), 'snow', 1);
  solid(k, x, z, w + 0.5, d + 0.5, h + rise, ry);
}

export function watchtower(k, { x, z, h = 7, snow = false }) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.put('bark', cyl(0.13, 0.17, h + 0.4, 6).rotateX(b * -0.07).rotateZ(a * 0.07), x + a * 1.35, h / 2, z + b * 1.35, 0, 1);
  for (const y of [h * 0.3, h * 0.62]) for (const s of [-1, 1]) { k.put('timber', box(2.9, 0.12, 0.12).rotateZ(s * 0.5), x, y, z + s * 1.35, 0, 1); k.put('timber', box(0.12, 0.12, 2.9).rotateX(s * 0.5), x + s * 1.35, y, z, 0, 1); }
  k.put('planks', box(3.8, 0.18, 3.8), x, h, z, 0, 1.4);
  for (const s of [-1, 1]) { k.put('planks', box(3.8, 0.8, 0.1), x, h + 0.6, z + s * 1.85, 0, 1.2); k.put('planks', box(0.1, 0.8, 3.8), x + s * 1.85, h + 0.6, z, 0, 1.2); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.put('timber', box(0.14, 2.2, 0.14), x + a * 1.7, h + 1.2, z + b * 1.7, 0, 1);
  k.put(snow ? 'snow' : 'roofBrown', cyl(0.05, 3.1, 1.9, 4).rotateY(Math.PI / 4), x, h + 3.1, z, 0, 1.5); k.put('glass', box(0.34, 0.5, 0.34), x, h + 1.6, z, 0, 1);
  k.collide(x, z, 3.2, 3.2, h);
}

/** Sharpened log palisade from a to b with an optional gate gap. */
export function palisade(k, { x1, z1, x2, z2, gate = 0 }) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 0.62), alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  for (let i = 0; i <= n; i++) { const u = i / n; if (gate && Math.abs(u - 0.5) * len < gate / 2) continue; const h = 2.7 + Math.sin(i * 12.9) * 0.35; k.put('bark', cyl(0.04, 0.32, h, 5), x1 + (x2 - x1) * u, h / 2, z1 + (z2 - z1) * u, i, 1); }
  for (const s of gate ? [-1, 1] : [0]) { const l = gate ? (len - gate) / 2 : len, o = s * (gate + l) / 2; k.collide((x1 + x2) / 2 + (alongX ? o : 0), (z1 + z2) / 2 + (alongX ? 0 : o), alongX ? l : 0.7, alongX ? 0.7 : l, 2.6); }
}

/** Colossal frozen eruption: overlapping blades of ice leaning out of one centre. */
export function iceSpire(k, { x, z, h = 12 }, rnd) {
  for (let i = 0; i < 11; i++) { const a = i * 2.4, u = i ? 0.35 + rnd() * 0.45 : 1, l = h * u, r = h * 0.085 * (0.7 + u * 0.6); k.put('ice', cyl(0.02, r, l, 5).translate(0, l / 2, 0).rotateZ(i ? 0.25 + rnd() * 0.45 : 0.05).rotateY(a), x + Math.cos(a) * (i ? 0.7 : 0), -0.2, z - Math.sin(a) * (i ? 0.7 : 0), 0, 1); }
  k.collide(x, z, h * 0.28, h * 0.28, h * 0.6);
}

export function stall(k, { x, z, ry = 0, cloth = 'clothRed' }) {
  const L = placer(k, x, z, ry);
  L(0, 0.55, 0.3, box(3, 1.1, 1), 'planks', 1.2);
  for (const a of [-1, 1]) for (const b of [-1, 1]) L(a * 1.6, 1.3 + (b < 0 ? 0.25 : 0), b * 1.05, box(0.12, 2.6 + (b < 0 ? 0.5 : 0), 0.12), 'timber', 1);
  for (let i = 0; i < 6; i++) L((i - 2.5) * 0.6, 2.75, 0.1, box(0.6, 0.06, 2.6).rotateX(0.2), i % 2 ? 'clothCream' : cloth, 1.4);
  for (let i = 0; i < 7; i++) L(-1.2 + i * 0.4, 1.2, 0.3 + (i % 2) * 0.25, new THREE.IcosahedronGeometry(0.17, 0), ['clothRed', 'gilt', 'clothTeal'][i % 3], 1);
  solid(k, x, z, 3.2, 1.6, 1.2, ry);
}

export function barn(k, { x, z, ry = 0, w = 10, d = 7 }) {
  const L = placer(k, x, z, ry), h = 4;
  L(0, h / 2, 0, box(w, h, d), 'planks', 2.2); L(0, 0.3, 0, box(w + 0.2, 0.6, d + 0.2), 'stone', 1.6);
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) L((i / 4 - 0.5) * w, h / 2, s * d / 2, box(0.24, h, 0.24), 'timber', 1);
  const rise = gable(L, h, w, d, 0.72, 'roofBrown', 0.7); gableEnds(L, h, w, d, rise, 'planks');
  L(0, 1.6, d / 2 + 0.08, box(3.2, 3.2, 0.12), 'timber', 1.4); for (const s of [-1, 1]) L(0, 1.6, d / 2 + 0.16, box(0.2, 4.2, 0.06).rotateZ(s * 0.76), 'planks', 1);
  solid(k, x, z, w, d, h + rise, ry);
}
export function hay(k, { x, z, ry = 0 }) { k.put('hay', cyl(0.75, 0.75, 1.3, 12).rotateZ(Math.PI / 2), x, 0.72, z, ry, 1); k.collide(x, z, 1.4, 1.4, 1.4); }
export function tent(k, { x, z, ry = 0, cloth = 'clothCream' }) {
  const L = placer(k, x, z, ry); for (const s of [-1, 1]) L(s * 0.95, 1.05, 0, box(2.7, 0.06, 3.6).rotateZ(-s * 0.88), cloth, 1.6);
  for (const e of [-1, 1]) L(0, 1.15, e * 1.85, box(0.1, 2.5, 0.1), 'timber', 1); solid(k, x, z, 2.6, 3.4, 1.6, ry);
}
export function campfire(k, { x, z }) {
  for (let i = 0; i < 8; i++) { const a = i * 0.785; k.put('stone', new THREE.DodecahedronGeometry(0.22), x + Math.cos(a) * 0.75, 0.1, z + Math.sin(a) * 0.75, a, 1); if (i < 4) k.put('bark', cyl(0.08, 0.1, 1.1, 5).rotateZ(0.9).rotateY(a * 2), x, 0.3, z, 0, 1); }
  (k.fires ??= []).push([x, z]); // flames are drawn by world/flame.js
}
/** Flat-topped timber bridge along X (ry 0) or Z. Deck is walkable (step height). */
export function bridge(k, { x, z, len = 14, w = 5, ry = 0 }) {
  const L = placer(k, x, z, ry), t = Math.abs(Math.sin(ry)) > 0.5;
  L(0, 0.12, 0, box(len, 0.24, w), 'planks', 1.2);
  for (const s of [-1, 1]) { for (let i = 0; i <= 6; i++) L((i / 6 - 0.5) * len, 0.65, s * w / 2, box(0.2, 1.3, 0.2), 'timber', 1); L(0, 1.2, s * w / 2, box(len, 0.14, 0.18), 'timber', 1); const [cx, cz] = at(x, z, ry, 0, s * w / 2); k.collide(cx, cz, t ? 0.3 : len, t ? len : 0.3, 1.2); }
  for (const e of [-0.28, 0.28]) L(e * len, -1, 0, box(0.9, 2.2, w * 0.9), 'stone', 1.6);
  k.collide(x, z, t ? w : len, t ? len : w, 0.24);
}
/** Town square centrepiece: a gilt broken ring over a stepped basin. */
export function ringFountain(k, { x, z, s = 1 }) {
  k.put('marble', cyl(3 * s, 3.2 * s, 0.7, 16), x, 0.35, z, 0, 2); k.put('water', new THREE.CircleGeometry(2.6 * s, 20).rotateX(-Math.PI / 2), x, 0.73, z, 0, 2); k.put('marble', cyl(0.5 * s, 0.9 * s, 2.2 * s, 8), x, 1.4 * s, z, 0, 1.6);
  k.put('gilt', new THREE.TorusGeometry(1.3 * s, 0.16 * s, 6, 28, Math.PI * 1.6).rotateZ(-0.7), x, 3.8 * s, z, 0.5, 1); k.collide(x, z, 6 * s, 6 * s, 1);
}

/** Layout key -> builder, so any arena file can list any piece. */
export const PIECES = { townhouses: townhouse, roundTowers: roundTower, walls: wallRun, gatehouses: gatehouse, stands: grandstand, citadels: citadel, cabins: cabin, watchtowers: watchtower, palisades: palisade, iceSpires: iceSpire, stalls: stall, barns: barn, hay, tents: tent, campfires: campfire, bridges: bridge, ringFountains: ringFountain };
