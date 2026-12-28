// Static collision world: axis-aligned boxes + arena bounds (ADR-005). Pure, unit-tested.
// A box: { minX, minY, minZ, maxX, maxY, maxZ }. The ground is y = 0.

export class StaticWorld {
  constructor(halfSize = 30) {
    this.boxes = [];
    this.halfSize = halfSize; this.cx = 0; this.cz = 0; // walkable square and its centre
    this.terrain = null; // (x, z) => ground height, set by world/ground.js
  }

  addBox(cx, cz, w, d, h, baseY = 0) {
    const b = { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY: baseY, maxY: baseY + h };
    this.boxes.push(b);
    return b;
  }

  floor(x, z) { return this.terrain ? this.terrain(x, z) : 0; }

  /** Highest walkable surface under a circle (x,z,r) whose top is at most feetY + stepUp. */
  groundHeight(x, z, r, feetY, stepUp) {
    let g = this.floor(x, z);
    for (const b of this.boxes) {
      if (b.maxY > feetY + stepUp || b.maxY <= g) continue;
      if (circleOverlapsRect(x, z, r * 0.6, b)) g = b.maxY;
    }
    return g;
  }

  /**
   * Push a vertical capsule (circle in XZ, spanning feetY..feetY+height) out of boxes it
   * overlaps, ignoring boxes it can step onto. Mutates pos {x, z}. Returns true if it hit something.
   */
  resolveCircle(pos, r, feetY, height, stepUp) {
    let hit = false;
    for (const b of this.boxes) {
      if (b.maxY <= feetY + stepUp || b.minY >= feetY + height) continue;
      const cx = clampN(pos.x, b.minX, b.maxX);
      const cz = clampN(pos.z, b.minZ, b.maxZ);
      let dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2), push = r - d;
        pos.x += (dx / d) * push; pos.z += (dz / d) * push;
      } else {
        // centre inside the box: exit through the nearest face
        const left = pos.x - b.minX, right = b.maxX - pos.x, back = pos.z - b.minZ, front = b.maxZ - pos.z;
        const m = Math.min(left, right, back, front);
        if (m === left) pos.x = b.minX - r; else if (m === right) pos.x = b.maxX + r;
        else if (m === back) pos.z = b.minZ - r; else pos.z = b.maxZ + r;
      }
    }
    const lim = this.halfSize - r, x0 = this.cx - lim, x1 = this.cx + lim, z0 = this.cz - lim, z1 = this.cz + lim;
    if (pos.x < x0) { pos.x = x0; hit = true; } else if (pos.x > x1) { pos.x = x1; hit = true; }
    if (pos.z < z0) { pos.z = z0; hit = true; } else if (pos.z > z1) { pos.z = z1; hit = true; }
    return hit;
  }

  /**
   * Ray vs. boxes (slab test). Origin o and direction dir (unit) are {x,y,z}.
   * Returns nearest hit distance in [0, maxDist], or maxDist if none. No allocations.
   */
  raycast(o, dir, maxDist) {
    let best = maxDist;
    for (const b of this.boxes) {
      const t = rayBox(o, dir, b, best);
      if (t >= 0 && t < best) best = t;
    }
    if (dir.y < 0 && !this.terrain) { const tg = -o.y / dir.y; if (tg >= 0 && tg < best) best = tg; } // ground
    return best;
  }
}

function clampN(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function circleOverlapsRect(x, z, r, b) {
  const dx = x - clampN(x, b.minX, b.maxX), dz = z - clampN(z, b.minZ, b.maxZ);
  return dx * dx + dz * dz < r * r;
}

// slab state shared by rayBox/slab (module scope = no per-call allocation)
let sMin = 0, sMax = 0;

function slab(oa, da, lo, hi) {
  if (Math.abs(da) < 1e-9) return oa >= lo && oa <= hi;
  let t1 = (lo - oa) / da, t2 = (hi - oa) / da;
  if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
  if (t1 > sMin) sMin = t1;
  if (t2 < sMax) sMax = t2;
  return sMin <= sMax;
}

function rayBox(o, d, b, maxT) {
  sMin = 0; sMax = maxT;
  if (!slab(o.x, d.x, b.minX, b.maxX)) return -1;
  if (!slab(o.y, d.y, b.minY, b.maxY)) return -1;
  if (!slab(o.z, d.z, b.minZ, b.maxZ)) return -1;
  return sMin;
}
