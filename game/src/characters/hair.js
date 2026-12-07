// Procedural hairstyles: a scalp cap plus oriented spikes/locks. Our own stylised interpretations of the
// written design facts (research/CHARACTER_DESIGNS.md). Returns geometries in bind space (head centre given).
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1);

/** Direction from azimuth (0 = front/+Z, PI/2 = left/+X) and elevation (0 = horizontal, PI/2 = up). */
function dir(az, el) { return _d.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize(); }

/**
 * A hair clump rooted on the scalp at (az, el), growing along (paz, pel): a flattened, tapered, curved
 * strand (quadratic bezier with a little gravity) instead of a straight cone, so hair reads as anime clumps.
 */
const RING = 5, STEPS = 4; // hair clumps: low ring count, the outline + toon shading carry the shape
const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _c = new THREE.Vector3(),
  _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), _ref = new THREE.Vector3();

function lock(c, R, az, el, paz, pel, len, r, droop = 0.25) {
  const root = dir(az, el).clone();
  const grow = dir(paz, pel).clone();
  _p0.set(c.x, c.y, c.z).addScaledVector(root, R * 0.8);
  _p1.copy(_p0).addScaledVector(grow, len * 0.55).addScaledVector(root, len * 0.15);
  _p2.copy(_p0).addScaledVector(grow, len);
  _p2.y -= len * droop; // gravity bend
  const pos = [];
  const ringAt = (t) => {
    const u = 1 - t;
    _c.set(0, 0, 0).addScaledVector(_p0, u * u).addScaledVector(_p1, 2 * u * t).addScaledVector(_p2, t * t);
    _t.set(0, 0, 0).addScaledVector(_p1.clone().sub(_p0), 2 * u).addScaledVector(_p2.clone().sub(_p1), 2 * t).normalize();
    _ref.copy(root);
    _n.crossVectors(_t, _ref); if (_n.lengthSq() < 1e-6) _n.set(1, 0, 0); _n.normalize();
    _b.crossVectors(_n, _t).normalize();
    const w = r * Math.pow(1 - t, 0.85) * 1.25, th = r * Math.pow(1 - t, 0.85) * 0.55; // flat ribbon-ish clump
    const ring = [];
    for (let k = 0; k < RING; k++) {
      const a = (k / RING) * Math.PI * 2;
      ring.push(_c.clone().addScaledVector(_n, Math.cos(a) * w).addScaledVector(_b, Math.sin(a) * th));
    }
    return ring;
  };
  const rings = [];
  for (let i = 0; i < STEPS; i++) rings.push(ringAt(i / STEPS));
  const tip = _p2.clone();
  for (let i = 0; i < STEPS - 1; i++) {
    for (let k = 0; k < RING; k++) {
      const a = rings[i][k], b = rings[i][(k + 1) % RING], c2 = rings[i + 1][k], d = rings[i + 1][(k + 1) % RING];
      pos.push(a, c2, b, b, c2, d);
    }
  }
  const last = rings[STEPS - 1];
  for (let k = 0; k < RING; k++) pos.push(last[k], tip, last[(k + 1) % RING]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.computeVertexNormals();
  return g;
}

function cap(c, R, cover = 0.56, back = 0.012) {
  const g = new THREE.SphereGeometry(R * 1.07, 14, 8, 0, Math.PI * 2, 0, Math.PI * cover);
  g.scale(0.95, 1.05, 1.02);
  // long caps tilt back: hairline stays above the brows in front, hair reaches lower behind
  if (cover > 0.52) g.rotateX(-(cover - 0.5) * 2.4);
  return g.translate(c.x, c.y + 0.004, c.z - back);
}

const rand = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const STYLES = {
  // Asta: messy short grey spikes, bangs over the forehead, one strand sticking straight up
  asta(c, R) {
    const g = [cap(c, R)], r = rand(7);
    for (let i = 0; i < 16; i++) {
      const az = (i / 16) * Math.PI * 2 + r() * 0.3, el = 0.35 + r() * 0.75;
      g.push(lock(c, R, az, el, az + (r() - 0.5) * 0.6, el + 0.25, 0.08 + r() * 0.05, 0.035));
    }
    for (let i = -2; i <= 2; i++) g.push(lock(c, R, i * 0.28, 0.75, i * 0.35, -0.35, 0.075, 0.03)); // bangs
    g.push(lock(c, R, 0.15, 1.45, 0.4, 1.35, 0.14, 0.018)); // the upright strand
    return g;
  },
  // Yuno: messy black, longer bangs and side locks, a little longer at the back
  yuno(c, R) {
    const g = [cap(c, R, 0.6)], r = rand(11);
    for (let i = 0; i < 14; i++) {
      const az = (i / 14) * Math.PI * 2 + r() * 0.3, el = 0.3 + r() * 0.7;
      const backish = Math.cos(az) < 0;
      g.push(lock(c, R, az, el, az, backish ? -0.4 : el, backish ? 0.12 : 0.09, 0.038));
    }
    for (let i = -2; i <= 2; i++) g.push(lock(c, R, i * 0.3, 0.85, i * 0.3, -0.7, 0.085, 0.03));
    g.push(lock(c, R, 1.2, 0.2, 1.3, -1.3, 0.14, 0.03), lock(c, R, -1.2, 0.2, -1.3, -1.3, 0.14, 0.03));
    return g;
  },
  // Noelle: long silver twin tails, centre bangs
  noelle(c, R) {
    const g = [cap(c, R, 0.62)];
    for (let i = -2; i <= 2; i++) g.push(lock(c, R, i * 0.25, 0.85, i * 0.2, -0.8, 0.075, 0.028));
    for (const s of [1, -1]) {
      g.push(lock(c, R, s * 1.35, 0.55, s * 1.5, 0.3, 0.06, 0.05)); // tie point
      const tail = new THREE.ConeGeometry(0.055, 0.5, 6, 1);
      tail.rotateX(Math.PI); tail.translate(0, -0.25, 0); tail.rotateZ(s * 0.25); tail.rotateX(-0.25);
      g.push(tail.translate(c.x + s * R * 1.05, c.y + 0.05, c.z - 0.03));
    }
    return g;
  },
  // Yami: medium black hair combed back, sticking outwards
  yami(c, R) {
    const g = [cap(c, R, 0.58, 0.02)], r = rand(5);
    for (let i = 0; i < 15; i++) {
      const az = Math.PI * 0.35 + (i / 15) * Math.PI * 1.3, el = 0.25 + r() * 0.7;
      g.push(lock(c, R, az, el, az + (r() - 0.5) * 0.4, -0.05 + r() * 0.4, 0.11 + r() * 0.05, 0.04));
    }
    for (let i = -1; i <= 1; i++) g.push(lock(c, R, i * 0.4, 1.0, Math.PI + i * 0.3, 0.9, 0.12, 0.04));
    return g;
  },
  // Revchi: messy, wavy long black hair to the shoulders
  revchi(c, R) {
    const g = [cap(c, R, 0.62)], r = rand(3);
    for (let i = 0; i < 14; i++) {
      const az = Math.PI * 0.4 + (i / 13) * Math.PI * 1.2;
      g.push(lock(c, R, az, 0.35, az + (r() - 0.5) * 0.3, -1.35, 0.24 + r() * 0.08, 0.04));
    }
    for (let i = -2; i <= 2; i++) g.push(lock(c, R, i * 0.34, 0.95, i * 0.55, -0.35, 0.08, 0.03));
    return g;
  },
  // Heath: short grey hair combed backwards
  heath(c, R) {
    const g = [cap(c, R, 0.5, 0.015)];
    for (let i = 0; i < 7; i++) g.push(lock(c, R, (i - 3) * 0.3, 0.9, Math.PI, 0.5, 0.09, 0.04));
    return g;
  },
  buzz: (c, R) => [cap(c, R, 0.5)],
  // hooded rogue mage: a cloth hood instead of hair
  hood(c, R) {
    const h = new THREE.SphereGeometry(R * 1.32, 12, 8, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI * 0.62);
    h.rotateY(Math.PI); h.scale(1, 1.15, 1.12);
    return [h.translate(c.x, c.y + 0.01, c.z - 0.02)];
  },
  none: () => [],
};

export function buildHair(style, center, R) { return (STYLES[style] || STYLES.none)(center, R); }
