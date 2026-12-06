// Small pure math helpers (no allocations). Tested in tests/math.test.js.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Frame-rate independent exponential smoothing factor for a rate (1/s) over dt. */
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

/** Move `current` toward `target` by at most `maxDelta`. */
export function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

/** Shortest signed angle difference b - a, in (-PI, PI]. */
export function angleDelta(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** Interpolate angles along the shortest path. */
export const lerpAngle = (a, b, t) => a + angleDelta(a, b) * t;

/**
 * Radial deadzone with rescale, writes into `out` ({x, y}).
 * Inputs inside `dz` become 0; the rest is remapped to 0..1 so small pushes still work.
 */
export function radialDeadzone(x, y, dz, out) {
  const len = Math.hypot(x, y);
  if (len <= dz) { out.x = 0; out.y = 0; return out; }
  const scaled = Math.min(1, (len - dz) / (1 - dz));
  out.x = (x / len) * scaled;
  out.y = (y / len) * scaled;
  return out;
}
