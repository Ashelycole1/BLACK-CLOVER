// Painted facial detail and eyes (canvas, no image assets). The face itself is real geometry (humanBody.js); this overlay adds
// hair-stroke brows, lip colour, blush, lashes, stubble and scars, projected from the front in metres around the eyes.
import * as THREE from 'three';

const S = 512;
export const FACE_SPAN = 0.2; // metres covered by the overlay; its centre sits FACE_DROP below the eyes
export const FACE_DROP = 0.03;
const U = S / FACE_SPAN, cache = new Map();
const rgba = (c, a) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
const srgb = (hex) => new THREE.Color(hex).convertLinearToSRGB();
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/** face = { skin, browColor: hex, brow: angle, lashes, stubble, scar, tired }; J = body joints (eyes, mouth). */
export function faceTexture(face, J, key) {
  if (cache.has(key)) return cache.get(key);
  let seed = 17; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), X = (x) => S / 2 + x * U, Y = (y) => S / 2 - (y + FACE_DROP) * U; // y relative to the eyes
  const ex = J.eyeL.x, my = J.mouth.y - J.eyeL.y, skin = srgb(face.skin), shade = skin.clone().multiply(new THREE.Color(0.55, 0.36, 0.32)), blush = skin.clone().multiply(new THREE.Color(0.95, 0.55, 0.5));
  const soft = (x, y, rx, ry, col, a) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * U, ry * U); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, rgba(col, a)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  soft(0, my * 0.62, 0.02, 0.014, blush, 0.3);
  const col = srgb(face.browColor), fem = !!face.lashes, tilt = face.brow ?? 0.2;
  for (const s of [-1, 1]) {
    soft(s * ex * 1.35, -0.036, 0.024, 0.018, blush, fem ? 0.3 : 0.2);
    soft(s * ex, -0.002, 0.024, 0.017, shade, face.tired ? 0.6 : 0.32);
    for (let i = 0; i < (fem ? 130 : 240); i++) { // brow: overlapping hairs along an arch
      const t = rnd(), x = ex * 0.42 + t * ex * 1.25, y = 0.0215 + Math.sin(t * 2.5) * 0.0042 + (t - 0.4) * tilt * 0.009, th = (fem ? 0.0026 : 0.0048) * (1 - t * 0.7), o = (rnd() - 0.5) * th;
      g.strokeStyle = rgba(col, 0.35 + rnd() * 0.45); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(s * x), Y(y + o)); g.lineTo(X(s * (x + 0.0035)), Y(y + o + 0.0022 * (1 - t * 1.5))); g.stroke();
    }
  }
  const lip = skin.clone().multiply(fem ? new THREE.Color(0.86, 0.45, 0.46) : new THREE.Color(0.84, 0.58, 0.54));
  soft(0, my + 0.004, 0.028, 0.008, lip, fem ? 0.95 : 0.7); soft(0, my - 0.006, 0.024, 0.009, lip, fem ? 0.95 : 0.7);
  if (face.stubble) for (let i = 0; i < 3400; i++) {
    const x = (rnd() - 0.5) * 0.13, y = my + 0.02 - rnd() * 0.075; if (Math.abs(x) < 0.026 && Math.abs(y - my) < 0.01) continue;
    g.fillStyle = 'rgba(38,26,22,0.34)'; g.fillRect(X(x), Y(y), 1.4, 2);
  }
  if (face.scar) for (const [lw, st] of [[7, rgba(blush, 0.6)], [2.5, 'rgba(255,225,210,0.75)']]) { g.lineCap = 'round'; g.lineWidth = lw; g.strokeStyle = st; g.beginPath(); g.moveTo(X(-0.036), Y(0.05)); g.quadraticCurveTo(X(0.003), Y(0.004), X(0.045), Y(-0.034)); g.stroke(); }
  const tex = texture(c); cache.set(key, tex); return tex;
}

/** Eyeball front: sclera with faint veins, fibrous iris, dark limbal ring, pupil. Planar-mapped onto the eye spheres. */
export function eyeTexture(hex) {
  const key = `eye${hex}`; if (cache.has(key)) return cache.get(key);
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), m = n / 2, R = n * 0.2, iris = srgb(hex);
  const w = g.createRadialGradient(m, m, R, m, m, m); w.addColorStop(0, '#ece6e0'); w.addColorStop(0.6, '#d8c9c0'); w.addColorStop(1, '#a87d74'); g.fillStyle = w; g.fillRect(0, 0, n, n);
  const r = g.createRadialGradient(m, m, R * 0.3, m, m, R); r.addColorStop(0, rgba(iris.clone().lerp(new THREE.Color(1, 0.95, 0.8), 0.25), 1)); r.addColorStop(0.7, rgba(iris.clone().multiplyScalar(0.8), 1)); r.addColorStop(1, rgba(iris.clone().multiplyScalar(0.22), 1));
  g.fillStyle = r; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
  for (let i = 0; i < 70; i++) { const a = i * 0.0898; g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.22)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(m + Math.cos(a) * R * 0.4, m + Math.sin(a) * R * 0.4); g.lineTo(m + Math.cos(a) * R * 0.92, m + Math.sin(a) * R * 0.92); g.stroke(); }
  g.fillStyle = '#080607'; g.beginPath(); g.arc(m, m, R * 0.42, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(m - R * 0.35, m - R * 0.38, R * 0.15, 0, 7); g.fill();
  const tex = texture(c); cache.set(key, tex); return tex;
}
