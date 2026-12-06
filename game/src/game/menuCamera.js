// Cinematic cameras for the front end: a slow dusk flyover of Hage behind the menus, and a framed
// "pedestal" shot of the selected character. Writes the engine camera directly (no gameplay input).
import { Vector3 } from 'three';

// Flyover keyframes: [camera x,y,z, look-at x,y,z]. Loops smoothly (Catmull-Rom).
const PATH = [
  [14, 7, 22, 0, 3, -10], [-12, 9, 18, -2, 4, -16], [-22, 6, -2, 0, 5, -18], [-8, 10, -6, 6, 3, 8],
  [16, 8, -2, -4, 3, 4], [20, 6, 14, 0, 2, -6],
];
const DURATION = 60; // seconds per loop

const _a = new Vector3(), _b = new Vector3(), _t = new Vector3();

function catmull(p0, p1, p2, p3, t, out, off) {
  const t2 = t * t, t3 = t2 * t;
  for (let k = 0; k < 3; k++) {
    const a = p0[off + k], b = p1[off + k], c = p2[off + k], d = p3[off + k];
    out.setComponent(k, 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3));
  }
}

export class MenuCamera {
  constructor(camera) { this.cam = camera; this.t = 0; this.mode = 'flyover'; this.blend = 1; this.focus = null; }

  setMode(mode, focus = null) { if (mode !== this.mode) { this.mode = mode; this.blend = 0; } this.focus = focus; }

  update(dt) {
    this.t = (this.t + dt / DURATION) % 1;
    this.blend = Math.min(1, this.blend + dt * 1.2);
    if (this.mode === 'pedestal' && this.focus) {
      const f = this.focus; // character on the square, camera low and to the right, slow drift
      const drift = Math.sin(this.t * Math.PI * 8) * 0.25;
      // camera faces +Z, so screen-right is -X: aim left of the character to sit them right of centre (grimoire covers the left)
      _a.set(f.x + 0.5 + drift, f.y + 1.2, f.z - 3.2);
      _b.set(f.x + 0.85, f.y + 0.95, f.z);
    } else {
      const n = PATH.length, s = this.t * n, i = Math.floor(s), u = s - i;
      const p = (k) => PATH[(i + k + n) % n];
      catmull(p(-1), p(0), p(1), p(2), u, _a, 0);
      catmull(p(-1), p(0), p(1), p(2), u, _b, 3);
    }
    // ease from wherever the camera is into the new shot
    const k = this.blend < 1 ? 0.08 : 1;
    this.cam.position.lerp(_a, k);
    _t.lerp(_b, k);
    this.cam.lookAt(_t);
  }
}
