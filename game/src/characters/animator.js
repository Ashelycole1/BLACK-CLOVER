// Procedural animator: locomotion cycles + keyframed action poses, blended and smoothed per bone.
// Purely visual (gameplay never reads bone transforms). No allocations per frame.
// API: const a = new Animator(humanoid); a.update(dt, params) where params is a reused object:
//   { speed, walkSpeed, sprintSpeed, grounded, vy, action, actionU (0..1), roll (0..1 or -1),
//     spin (radians), dead (0..1), weaponStance: 'sword'|'none' }
import { BONES } from './rig.js';
import { ACTIONS, STANCES } from './poses.js';
import { damp } from '../util/math.js';

const NAMES = BONES.map((b) => b[0]);
const TAU = Math.PI * 2;

export class Animator {
  constructor(h) {
    this.h = h;
    this.bones = NAMES.map((n) => h.bones[n]);
    this.t = NAMES.map(() => ({ x: 0, y: 0, z: 0 })); // targets
    this.idx = Object.fromEntries(NAMES.map((n, i) => [n, i]));
    this.hipsBindY = h.bones.hips.position.y;
    this.phase = 0; this.time = 0; this.air = 0; this.move = 0;
    this.blinkIn = 1.5 + Math.random() * 3; this.blinkT = 0; this.blinkSeed = Math.random() * 6.28;
  }

  _add(pose, w) {
    if (w <= 0) return;
    for (const name in pose) {
      const i = this.idx[name], v = pose[name], t = this.t[i];
      t.x += v[0] * w; t.y += v[1] * w; t.z += v[2] * w;
    }
  }

  _set(name, x, y, z) { const t = this.t[this.idx[name]]; t.x += x; t.y += y; t.z += z; }

  /** Sample keyframes at u and add them with weight w (linear between keys, smoothstep eased). */
  _keys(keys, u, w) {
    let k = 0;
    while (k < keys.length - 2 && u > keys[k + 1][0]) k++;
    const [t0, a] = keys[k], [t1, b] = keys[k + 1];
    let f = t1 > t0 ? (u - t0) / (t1 - t0) : 1;
    f = f < 0 ? 0 : f > 1 ? 1 : f;
    f = f * f * (3 - 2 * f);
    this._add(a, w * (1 - f));
    this._add(b, w * f);
  }

  update(dt, p) {
    this.time += dt;
    for (const t of this.t) { t.x = 0; t.y = 0; t.z = 0; }

    const walkW = Math.min(1, p.speed / p.walkSpeed);
    const runW = Math.max(0, Math.min(1, (p.speed - p.walkSpeed) / Math.max(0.01, p.sprintSpeed - p.walkSpeed)));
    this.move += (walkW - this.move) * damp(10, dt);
    this.air += ((p.grounded ? 0 : 1) - this.air) * damp(12, dt);
    const ground = 1 - this.air, mw = this.move * ground;
    const acting = !!p.action;
    const actW = acting ? 1 : 0;
    const locoW = acting ? 0.35 : 1; // legs keep cycling a bit under actions

    // ---- locomotion cycle ----
    this.phase = (this.phase + TAU * (p.speed / (1.25 + 0.6 * runW)) * dt) % TAU;
    const s = Math.sin(this.phase), c = Math.cos(this.phase);
    const legA = (0.5 + 0.35 * runW) * mw * locoW, armA = (0.4 + 0.45 * runW) * mw * (1 - actW);
    this._set('thighL', -s * legA, 0, 0); this._set('thighR', s * legA, 0, 0);
    this._set('shinL', (0.15 + 0.85 * Math.max(0, -c)) * mw * locoW * (1 + runW * 0.4), 0, 0);
    this._set('shinR', (0.15 + 0.85 * Math.max(0, c)) * mw * locoW * (1 + runW * 0.4), 0, 0);
    this._set('upperArmL', s * armA, 0, 0.09); this._set('upperArmR', -s * armA, 0, -0.09);
    this._set('foreArmL', -(0.2 + 0.6 * runW) * mw, 0, 0); this._set('foreArmR', -(0.2 + 0.6 * runW) * mw, 0, 0);
    this._set('spine', 0.06 * mw + 0.18 * runW * mw, s * 0.12 * mw, 0);
    this._set('chest', 0, -s * 0.07 * mw, 0);
    // idle breathing
    const br = Math.sin(this.time * 2.1) * 0.025 * (1 - mw);
    this._set('chest', br, 0, 0); this._set('neck', -br, 0, 0);

    // standing: weight shifts from leg to leg, elbows soft, the gaze wanders
    const iw = (1 - this.move) * ground * (acting ? 0 : 1), sw = Math.sin(this.time * 0.55 + this.blinkSeed);
    this._set('hips', 0, 0, sw * 0.035 * iw); this._set('thighL', -0.04 * iw, 0.1 * iw, (0.05 - sw * 0.035) * iw); this._set('thighR', 0.03 * iw, -0.16 * iw, (-0.06 - sw * 0.035) * iw);
    this._set('shinL', 0.07 * iw, 0, 0); this._set('shinR', 0.03 * iw, 0, 0); this._set('spine', 0, 0, -sw * 0.05 * iw); this._set('chest', -0.03 * iw, 0, 0);
    this._set('head', 0.02 * iw, (Math.sin(this.time * 0.37 + this.blinkSeed * 2) + Math.sin(this.time * 0.83)) * 0.09 * iw, sw * 0.02 * iw);
    this._set('upperArmL', 0.04 * iw, 0, 0.12 * iw); this._set('upperArmR', 0.04 * iw, 0, -0.12 * iw); this._set('foreArmL', -0.24 * iw, 0, 0); this._set('foreArmR', -0.24 * iw, 0, 0);

    // weapon stance (blend shoulder-rest idle -> trailing run)
    if (p.weaponStance === 'sword' && !acting) {
      this._add(STANCES.swordIdle, (1 - this.move) * ground);
      this._add(STANCES.swordRun, this.move * ground);
    }
    this._add(STANCES.air, this.air * (1 - actW));

    // ---- actions ----
    if (acting && ACTIONS[p.action]) this._keys(ACTIONS[p.action], p.actionU, 1);
    if (p.roll >= 0) this._add(STANCES.tuck, Math.sin(Math.min(1, p.roll) * Math.PI) * 1.2);

    // ---- apply with smoothing ----
    const k = damp(acting || p.roll >= 0 ? 28 : 14, dt);
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i].rotation, t = this.t[i];
      b.x += (t.x - b.x) * k; b.y += (t.y - b.y) * k; b.z += (t.z - b.z) * k;
    }
    const bob = Math.abs(c) * 0.035 * mw - (p.roll >= 0 ? 0.25 * Math.sin(Math.min(1, p.roll) * Math.PI) : 0);
    this.h.bones.hips.position.y = this.hipsBindY - bob;

    // ---- whole-body transforms ----
    const body = this.h.body;
    body.rotation.y = p.spin || 0;
    if (p.roll >= 0) {
      // roll about a pivot at hip height: position = pivot - R * pivot
      const a = Math.min(1, p.roll) * TAU, piv = 0.45;
      body.rotation.x = a;
      body.position.set(0, piv * (1 - Math.cos(a)), -piv * Math.sin(a));
    } else {
      body.rotation.x = -(p.dead || 0) * Math.PI * 0.5;
      body.position.set(0, (p.dead || 0) * 0.15, 0);
    }
    this.h.sync?.(dt); // VRM models: convert proxy bones to the VRM rig
    // blink: the lids close for ~0.1 s every few seconds
    if (this.h.blink && dt > 0) {
      if (this.blinkT > 0) { this.blinkT -= dt; if (this.blinkT <= 0) this.h.blink(false); }
      else if ((this.blinkIn -= dt) <= 0) { this.h.blink(true); this.blinkT = 0.11; this.blinkIn = 2 + Math.random() * 4; }
    }
  }
}

/** Fresh params object (allocate once per character). */
export const animParams = () => ({
  speed: 0, walkSpeed: 5, sprintSpeed: 8, grounded: true, vy: 0,
  action: null, actionU: 0, roll: -1, spin: 0, dead: 0, weaponStance: 'none',
});
