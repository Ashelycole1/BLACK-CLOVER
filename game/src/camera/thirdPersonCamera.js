// Third-person orbit camera: look input in fixed update, smoothed follow + wall pull-in + shake at render.
// API: update(dt, input) | render(targetX, targetY, targetZ, frameDt) | shake(intensity, duration)
import { clamp, damp, lerpAngle } from '../util/math.js';

export const CAMERA_TUNING = Object.freeze({
  distance: 4.6,
  minDistance: 0.9,
  targetHeight: 1.35,
  shoulder: 0.35, // slight right offset so the character doesn't block the centre
  pitchMin: -0.55, // looking up from below
  pitchMax: 1.15,
  followRate: 18, // 1/s smoothing of the follow target
  pullInPadding: 0.25,
  zoomOutRate: 6, // ease back out after a wall pull-in
  shakeFrequency: 32,
  maxShake: 0.35,
});

export class ThirdPersonCamera {
  constructor(camera, world, tuning = CAMERA_TUNING) {
    this.cam = camera;
    this.world = world;
    this.t = tuning;
    this.yaw = 0; this.pitch = 0.32;
    this.prevYaw = 0; this.prevPitch = 0.32;
    this.focus = { x: 0, y: 0, z: 0 };
    this.dist = tuning.distance;
    this.kickT = 0; this.kickAmp = 0; this.shakeT = 0; this.shakeDur = 0; this.shakeAmp = 0; this.shakeTime = 0;
    this.shakeEnabled = localStorage.getItem('clover.shake') !== 'off';
    this._o = { x: 0, y: 0, z: 0 };
    this._d = { x: 0, y: 0, z: 0 };
    this._snapped = false;
    this.extraDistance = 0; // lock-on adds distance to keep big targets in frame
  }

  setYaw(yaw) { this.yaw = this.prevYaw = yaw; }

  /** Fixed tick: apply look input (radians this tick, already scaled by the source). */
  update(dt, input) {
    this.prevYaw = this.yaw; this.prevPitch = this.pitch;
    const look = input.axis('look');
    this.yaw -= look.x;
    this.pitch = clamp(this.pitch + look.y, this.t.pitchMin, this.t.pitchMax);
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
  }

  shake(intensity, duration = 0.12) {
    if (!this.shakeEnabled) return;
    this.shakeAmp = Math.min(this.t.maxShake, Math.max(this.shakeAmp * (this.shakeT > 0 ? 1 : 0), intensity));
    this.shakeT = this.shakeDur = Math.min(0.15, duration); // COMBAT_AND_BALANCE: <= 150 ms
  }

  /** Brief field-of-view punch (degrees). Negative pulls in, positive rushes out. */
  kick(deg, seconds = 0.3) { if (!this.shakeEnabled) return; this.kickAmp = deg; this.kickT = this.kickDur = seconds; }

  /** Render: place the camera around the interpolated target. alpha interpolates look between ticks. */
  render(tx, ty, tz, frameDt, alpha) {
    const t = this.t;
    const yaw = lerpAngle(this.prevYaw, this.yaw, alpha);
    const pitch = this.prevPitch + (this.pitch - this.prevPitch) * alpha;

    // smooth follow of the focus point
    const k = this._snapped ? damp(t.followRate, frameDt) : 1;
    this._snapped = true;
    this.focus.x += (tx - this.focus.x) * k;
    this.focus.y += (ty + t.targetHeight - this.focus.y) * k;
    this.focus.z += (tz - this.focus.z) * k;

    // orbit direction from focus to camera; shoulder offset along camera right
    const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const o = this._o, d = this._d;
    o.x = this.focus.x + cy * t.shoulder; o.y = this.focus.y; o.z = this.focus.z - sy * t.shoulder;
    d.x = sy * cp; d.y = sp; d.z = cy * cp;

    // wall pull-in: snap in instantly, ease back out
    const maxD = t.distance + this.extraDistance;
    const hit = this.world.raycast(o, d, maxD + t.pullInPadding) - t.pullInPadding;
    const want = clamp(hit, t.minDistance, maxD);
    this.dist = want < this.dist ? want : this.dist + (want - this.dist) * damp(t.zoomOutRate, frameDt);

    let px = o.x + d.x * this.dist, py = o.y + d.y * this.dist, pz = o.z + d.z * this.dist;
    const low = (this.world.floor?.(px, pz) ?? 0) + 0.3; if (py < low) py = low;

    if (this.shakeT > 0) {
      this.shakeTime += frameDt;
      const a = this.shakeAmp * (this.shakeT / this.shakeDur);
      const f = this.shakeTime * t.shakeFrequency;
      px += Math.sin(f * 1.3) * a; py += Math.sin(f * 1.7 + 1) * a; pz += Math.sin(f * 1.1 + 2) * a;
    }

    if (this.kickT > 0) { this.kickT = Math.max(0, this.kickT - frameDt); this.baseFov ??= this.cam.fov; const u = this.kickT / this.kickDur; this.cam.fov = this.baseFov + this.kickAmp * u * u; this.cam.updateProjectionMatrix(); }
    this.cam.position.set(px, py, pz);
    this.cam.lookAt(o.x, o.y, o.z);
  }
}
