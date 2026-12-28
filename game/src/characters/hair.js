// Haircuts built from locks that are traced along the skull: each lock leaves the scalp, follows a combing direction, is
// pushed out by the head, neck and shoulders, and falls under gravity. Original, natural cuts shared by the whole cast.
// buildHair(style, C, R, hero) -> { locks: [geometry], tone: [brightness per lock] } in bind space (C = skull centre, R = radius).
import * as THREE from 'three';

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _s = new THREE.Vector3(), _w = new THREE.Vector3();
const SQ = { x: 0.89, y: 1.06, z: 1 }; // skulls are narrower and taller than a ball
const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mix = (a, b, t) => a + (b - a) * t, clamp = (x) => Math.min(1, Math.max(0, x));

/** az: 0 = front, + = left; el: height on the skull. comb = [x, y, z] growing direction, lift = how far it stands off. */
function trace(C, R, { az, el, comb, len, width, lift, fall, wave = 0, phase = 0, steps }) {
  const path = [], norm = [], seg = len / steps;
  _n.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); _p.copy(_n).multiplyScalar(R * 1.02);
  _d.set(...comb).normalize().addScaledVector(_n, lift).normalize();
  for (let i = 0; i <= steps; i++) {
    path.push(_p.clone()); norm.push(_n.clone());
    const t = i / steps;
    _d.y -= fall * (0.35 + t) * (6 / steps); _d.x += Math.sin(t * 7 + phase) * wave; _d.z += Math.cos(t * 6 + phase) * wave * 0.6; _d.normalize();
    if (_p.y > -R * 0.35) { const out = _d.dot(_n); if (out > lift * 0.45) _d.addScaledVector(_n, lift * 0.45 - out).normalize(); } // lie along the skull
    _p.addScaledVector(_d, seg);
    // stay outside the head; below the ears, outside the neck and then the shoulders
    const l = _p.length(), clear = R * (1.045 + 0.12 * lift + 0.03 * t);
    if (l < clear) { _p.multiplyScalar(clear / l); _s.copy(path[i]); _d.copy(_p).sub(_s).normalize(); }
    if (_p.y < -R * 0.5) { const h = Math.hypot(_p.x, _p.z) || 1e-4, need = mix(R * 0.86, R * 1.55, clamp((-_p.y - R * 0.9) / (R * 1.7))); if (h < need) { _p.x *= need / h; _p.z *= need / h; } }
    _n.set(_p.x, Math.max(0, _p.y), _p.z).normalize();
  }
  return ribbon(C, path, norm, width);
}

/** A thin, slightly domed ribbon that tapers to a point. */
function ribbon(C, path, norm, width) {
  const pos = [], nor = [], strand = [], idx = [], n = path.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)];
    _d.copy(b).sub(a).normalize(); _w.crossVectors(_d, norm[i]).normalize(); _s.crossVectors(_w, _d).normalize();
    const w = width * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5)) * Math.pow(1 - t, 0.5), th = width * 0.3 * Math.pow(1 - t, 0.5);
    for (const [x, y] of [[-1, 0], [-0.45, 0.8], [0.45, 0.8], [1, 0], [0, -0.5]]) {
      _p.copy(path[i]).addScaledVector(_w, x * w).addScaledVector(_s, y * th);
      pos.push(C.x + _p.x * SQ.x, C.y + _p.y * SQ.y, C.z + _p.z * SQ.z); strand.push(2 + x * 0.4);
      _p.copy(norm[i]).multiplyScalar(0.6).addScaledVector(_s, y < 0 ? -0.6 : 0.5).addScaledVector(_w, x * 0.45).normalize(); nor.push(_p.x, _p.y, _p.z); // soft normals: the hair shades as one mass
    }
    if (i < n) for (let k = 0; k < 5; k++) { const q = i * 5 + k, r = i * 5 + ((k + 1) % 5); idx.push(q, r, q + 5, r, r + 5, q + 5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('strand', new THREE.Float32BufferAttribute(strand, 1)); g.setIndex(idx);
  return g.toNonIndexed();
}

/**
 * Cuts. Each layer: count of locks, az range (mirrored spread), el range, and comb/len/lift/fall as values or fn(az, el).
 * Later layers lie over earlier ones.
 */
const back = (az) => (1 - Math.cos(az)) / 2; // 0 front .. 1 back
const CUTS = {
  // short textured crop: tight sides, choppy top pushed forward
  crop: [
    { n: 34, az: [0.9, 3.14], el: [-0.2, 0.55], comb: (a) => [Math.sin(a) * 0.3, -1, -0.25], len: 0.035, width: 0.01595, lift: 0.12, fall: 0.05 },
    { n: 46, az: [0, 3.14], el: [0.6, 1.35], comb: (a, e, r) => [Math.sin(a) * 0.4 + (r - 0.5) * 0.9, 0.35, 0.75 + (r - 0.5) * 0.5], len: 0.058, width: 0.01812, lift: 0.5, fall: 0.1 },
    { n: 15, az: [0, 0.75], el: [0.72, 0.95], comb: (a, e, r) => [Math.sin(a) * 0.5 + 0.35 + (r - 0.5) * 0.5, 0.1, 1], len: 0.055, width: 0.0174, lift: 0.4, fall: 0.2 },
  ],
  // medium layers, side part, soft sweep over the brow
  layered: [
    { n: 36, az: [0.95, 3.14], el: [-0.25, 0.5], comb: (a) => [Math.sin(a) * 0.35, -1, -0.12], len: 0.075, width: 0.01957, lift: 0.1, fall: 0.1 },
    { n: 40, az: [0.5, 3.14], el: [0.5, 1.25], comb: (a, e, r) => [Math.sin(a) + (r - 0.5) * 0.5, -0.2, Math.cos(a) - 0.2], len: 0.12, width: 0.021, lift: 0.1, fall: 0.3 },
    { n: 18, az: [0, 0.8], el: [0.85, 1.15], comb: (a, e, r) => [(a > -0.25 ? 1 : -0.9) + (r - 0.5) * 0.4, 0.15, 0.75], len: 0.1, width: 0.01957, lift: 0.32, fall: 0.24 },
  ],
  // long, side parted, loose waves behind the shoulders with two front sections
  long: [
    { n: 44, az: [1.25, 3.14], el: [-0.1, 0.7], comb: (a) => [Math.sin(a) * 0.35, -1, -0.45], len: 0.36, width: 0.02755, lift: 0.04, fall: 0.3, wave: 0.07 },
    { n: 36, az: [0.5, 3.14], el: [0.75, 1.4], comb: (a, e, r) => [Math.sin(a) * 1.1 + (r - 0.5) * 0.3, -0.1, Math.cos(a) * 0.3 - 0.7], len: 0.32, width: 0.0261, lift: 0.08, fall: 0.3, wave: 0.05 },
    { n: 16, az: [0.45, 1.1], el: [0.8, 1.15], comb: (a) => [Math.sign(a) * 1, -0.1, 0.2], len: 0.24, width: 0.01812, lift: 0.14, fall: 0.3, wave: 0.05 },
  ],
  // swept back over short sides
  swept: [
    { n: 34, az: [0.95, 3.14], el: [-0.2, 0.45], comb: (a) => [Math.sin(a) * 0.2, -0.75, -0.7], len: 0.045, width: 0.01667, lift: 0.05, fall: 0.04 },
    { n: 48, az: [0, 2.6], el: [0.62, 1.4], comb: (a, e, r) => [Math.sin(a) * 0.3 + (r - 0.5) * 0.35, 0.3, -1], len: 0.125, width: 0.0203, lift: 0.3, fall: 0.13 },
  ],
  // wavy, to the shoulders, centre part
  shoulder: [
    { n: 42, az: [1.0, 3.14], el: [-0.1, 0.65], comb: (a) => [Math.sin(a) * 0.4, -1, -0.25], len: 0.21, width: 0.02465, lift: 0.06, fall: 0.25, wave: 0.12 },
    { n: 38, az: [0.3, 3.14], el: [0.7, 1.35], comb: (a, e, r) => [Math.sin(a) * 1.2 + (r - 0.5) * 0.3, -0.05, Math.cos(a) * 0.2 - 0.1], len: 0.22, width: 0.0232, lift: 0.14, fall: 0.28, wave: 0.12 },
  ],
  // short and combed flat to the back
  slick: [
    { n: 34, az: [0.95, 3.14], el: [-0.2, 0.5], comb: (a) => [Math.sin(a) * 0.15, -0.6, -0.8], len: 0.05, width: 0.0174, lift: 0.02, fall: 0.03 },
    { n: 40, az: [0, 2.4], el: [0.66, 1.4], comb: (a) => [Math.sin(a) * 0.25, 0.2, -1], len: 0.11, width: 0.0203, lift: 0.08, fall: 0.06 },
  ],
};

function hood(c, R) { // cloth, not hair
  const h = new THREE.SphereGeometry(R * 1.32, 28, 18, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI * 0.62).rotateY(Math.PI).scale(1, 1.15, 1.12);
  return h.translate(c.x, c.y + 0.01, c.z - 0.02).toNonIndexed();
}

export function buildHair(style, C, R, hero = true) {
  if (style === 'hood') return { locks: [hood(C, R)], tone: [1] };
  const locks = [], tone = [], rnd = rand(19), share = hero ? 1 : 0.42, val = (v, ...a) => (typeof v === 'function' ? v(...a) : v);
  for (const L of CUTS[style] ?? []) {
    const n = Math.round(L.n * share), rows = Math.max(1, Math.round(Math.sqrt(n / 5)));
    for (let i = 0; i < n; i++) {
      const row = i % rows, u = (Math.floor(i / rows) + 0.5 + (rnd() - 0.5) * 0.7) / Math.ceil(n / rows), side = u < 0.5 ? -1 : 1, k = Math.abs(u - 0.5) * 2;
      const az = side * mix(L.az[0], L.az[1], k), el = mix(L.el[0], L.el[1], clamp((row + rnd()) / rows)), size = 0.8 + rnd() * 0.4;
      locks.push(trace(C, R, { az, el, comb: val(L.comb, az, el, rnd()), len: L.len * size * (1 - 0.1 * back(az)), width: (L.width * (hero ? 1 : 1.55)) * (0.85 + rnd() * 0.3), lift: L.lift * (0.7 + rnd() * 0.6), fall: L.fall, wave: L.wave ?? 0, phase: rnd() * 6, steps: L.len > 0.15 ? (hero ? 11 : 7) : hero ? 6 : 4 }));
      tone.push(0.78 + rnd() * 0.44);
    }
  }
  return { locks, tone };
}
