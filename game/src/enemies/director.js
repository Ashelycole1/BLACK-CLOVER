// Enemy director: attack tokens (COMBAT doc: only 2 melee attackers at once, others circle),
// separation between enemies, and the live enemy list.
import { DIRECTOR } from '../data/enemies.js';

export class Director {
  constructor() {
    this.enemies = [];
    this.tokens = { melee: new Set(), caster: new Set() };
  }

  add(e) { this.enemies.push(e); }
  remove(e) {
    const i = this.enemies.indexOf(e); if (i >= 0) this.enemies.splice(i, 1);
    this.release(e);
  }
  get aliveCount() { let n = 0; for (const e of this.enemies) if (e.alive) n++; return n; }

  request(e, kind) {
    const set = this.tokens[kind];
    if (set.has(e)) return true;
    const max = kind === 'melee' ? DIRECTOR.maxMeleeAttackers : DIRECTOR.maxCasters;
    if (set.size >= max) return false;
    set.add(e); return true;
  }

  release(e) { this.tokens.melee.delete(e); this.tokens.caster.delete(e); }

  /** Push overlapping enemies apart (cheap O(n^2), n <= 7). */
  separate() {
    const list = this.enemies, s = DIRECTOR.separation;
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; if (!b.alive) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = Math.max(s, a.radius + b.radius);
        if (d < min && d > 1e-4) {
          const push = (min - d) / 2, nx = dx / d, nz = dz / d;
          a.pos.x -= nx * push; a.pos.z -= nz * push; b.pos.x += nx * push; b.pos.z += nz * push;
        }
      }
    }
  }
}
