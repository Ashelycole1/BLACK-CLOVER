// Boot foot: a smooth lofted upper and a flat sole, fitted to the foot of a real body so no toes show through.
import * as THREE from 'three';

const RINGS = 14, SEG = 18;
const lerpAt = (table, t) => { let i = 0; while (i < table.length - 2 && t > table[i + 1][0]) i++; const [a, x] = table[i], [b, y] = table[i + 1], k = Math.min(1, Math.max(0, (t - a) / (b - a))); return x + (y - x) * k * k * (3 - 2 * k); };
const WIDTH = [[0, 0.3], [0.1, 0.72], [0.35, 0.74], [0.68, 1], [0.88, 0.84], [1, 0.3]]; // share of the foot's half width, heel to toe
const TOP = [[0, 0.7], [0.08, 1], [0.32, 1.02], [0.6, 0.66], [0.88, 0.46], [1, 0.26]]; // share of the ankle height

/** @param M body mesh, @param s +1 left / -1 right, @param ankle joint. Returns { upper, sole } geometries. */
export function shoeGeometry(M, s, ankle) {
  let toe = null, heel = 9; const low = [];
  for (let i = 0; i < M.P.length; i += 3) if (M.P[i] * s > 0 && M.P[i + 1] < 0.07) { const p = [M.P[i], M.P[i + 2]]; low.push(p); if (!toe || p[1] > toe[1]) toe = p; }
  const yaw = Math.atan2(toe[0] - ankle.x, toe[1] - ankle.z) * 0.6, c = Math.cos(yaw), n = Math.sin(yaw); // foot direction
  let front = -9, l = 9, r = -9;
  for (const [x, z] of low) { const dx = x - ankle.x, dz = z - ankle.z, along = dx * n + dz * c, side = dx * c - dz * n; front = Math.max(front, along); heel = Math.min(heel, along); l = Math.min(l, side); r = Math.max(r, side); }
  heel -= 0.012; front += 0.016; const half = (r - l) / 2 + 0.008, mid = (l + r) / 2, H = ankle.y + 0.025;
  const loft = (grow, y0, height, flat) => {
    const pos = [], idx = [];
    for (let i = 0; i <= RINGS; i++) {
      const t = i / RINGS, z = heel - grow + (front - heel + grow * 2) * t, w = half * lerpAt(WIDTH, t) + grow, h = height ?? H * lerpAt(TOP, t);
      for (let k = 0; k <= SEG; k++) {
        const a = (k / SEG) * Math.PI * 2, e = flat ? 0.25 : 0.72, cx = Math.cos(a), sy = Math.sin(a), x = mid + Math.sign(cx) * Math.abs(cx) ** e * w, y = y0 + (Math.sign(sy) * Math.abs(sy) ** e * 0.5 + 0.5) * h;
        pos.push(ankle.x + x * c + z * n, y, ankle.z - x * n + z * c);
        if (i < RINGS && k < SEG) { const q = i * (SEG + 1) + k; idx.push(q, q + 1, q + SEG + 1, q + 1, q + SEG + 2, q + SEG + 1); }
      }
    }
    for (const [ring, flip] of [[0, true], [RINGS, false]]) { const b = ring * (SEG + 1); for (let k = 1; k < SEG - 1; k++) idx.push(b, b + (flip ? k + 1 : k), b + (flip ? k : k + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  return { upper: loft(0, 0.008), sole: loft(0.005, 0, 0.022, true) };
}
