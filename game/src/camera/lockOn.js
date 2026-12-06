// Lock-on: pick the best enemy in the camera's view cone, keep the camera framed on it.
// Toggle with the lockOn action; auto-releases when the target dies or gets too far.
import { lerpAngle, damp } from '../util/math.js';

const MAX_DIST = 20, CONE_COS = 0.3;

export class LockOn {
  constructor(cam, player, director) {
    this.cam = cam; this.player = player; this.director = director;
    this.target = null;
  }

  toggle() {
    if (this.target) { this.release(); return; }
    this.target = this.pick();
    this.player.lockTarget = this.target;
  }

  release() { this.target = null; this.player.lockTarget = null; this.cam.extraDistance = 0; }

  pick() {
    const p = this.player.pos, fx = -Math.sin(this.cam.yaw), fz = -Math.cos(this.cam.yaw);
    let best = null, bestScore = Infinity;
    for (const e of this.director.enemies) {
      if (!e.alive) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d > MAX_DIST || d < 0.01) continue;
      const cos = (dx * fx + dz * fz) / d;
      if (cos < CONE_COS) continue;
      const score = d * (2 - cos) * (e.d.kind === 'boss' ? 0.6 : 1); // prefer centred, close, bosses
      if (score < bestScore) { bestScore = score; best = e; }
    }
    if (best) return best;
    // nothing in view: fall back to the nearest enemy in range
    let nd = MAX_DIST;
    for (const e of this.director.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
      if (d < nd) { nd = d; best = e; }
    }
    return best;
  }

  /** Fixed update: steer camera yaw toward the target (mouse can still nudge it). */
  update(dt) {
    const t = this.target;
    if (!t) return;
    if (!t.alive || Math.hypot(t.pos.x - this.player.pos.x, t.pos.z - this.player.pos.z) > MAX_DIST + 4) {
      // retarget to the next enemy automatically, or release
      this.target = this.pick(); this.player.lockTarget = this.target;
      if (!this.target) { this.cam.extraDistance = 0; return; }
    }
    const p = this.player.pos;
    const want = Math.atan2(-(t.pos.x - p.x), -(t.pos.z - p.z)); // camera forward = (-sin, -cos)
    this.cam.yaw = lerpAngle(this.cam.yaw, want, damp(6, dt));
    // frame the whole target: tall/boss targets and close ones pull the camera up and back a little
    const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z);
    const wantPitch = t.d?.kind === 'boss' ? 0.18 : 0.26;
    this.cam.pitch += (wantPitch - this.cam.pitch) * damp(3, dt);
    this.cam.extraDistance = t.d?.kind === 'boss' ? Math.max(0, 3 - d * 0.3) : 0;
  }
}
