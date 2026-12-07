// Wave spawner: builds enemies from data, staggers spawns, caps active enemies, reports when a wave is clear.
import { Enemy } from './enemy.js';
import { Revchi } from './revchi.js';
import { ENEMIES, DIRECTOR } from '../data/enemies.js';
import { LOOKS } from '../data/characters/looks.js';
import { spawnHumanoid } from '../characters/humanoid.js';
import { Animator, animParams } from '../characters/animator.js';

export class Spawner {
  constructor(ctx, spawns) {
    this.ctx = ctx; this.spawns = spawns;
    this.queue = []; this.timer = 0; this.active = false; this.onClear = null;
    this.spawnIndex = 0;
  }

  create(type, x, z) {
    const data = ENEMIES[type];
    const h = spawnHumanoid(LOOKS[data.looks], data.looks);
    const Cls = data.kind === 'boss' ? Revchi : Enemy; // all bosses share the data-driven boss engine (revchi.js)
    const e = new Cls(type, data, this.ctx, h, new Animator(h), animParams());
    e.place(x, z);
    this.ctx.scene.add(h.root);
    this.ctx.director.add(e);
    this.ctx.combat.add(e);
    return e;
  }

  /** Build each enemy type's template once up front (avoids a stall when the first one spawns mid-fight). */
  prewarm(types = ['thug', 'rogueMage']) {
    for (const t of types) { const d = ENEMIES[t]; spawnHumanoid(LOOKS[d.looks], d.looks); }
  }

  /** Start a wave: [['thug', 3], ['rogueMage', 1]]. */
  startWave(groups, onClear) {
    this.queue = [];
    for (const [type, n] of groups) for (let i = 0; i < n; i++) this.queue.push(type);
    this.queue.sort(() => Math.random() - 0.5);
    this.timer = 0.3; this.active = true; this.onClear = onClear;
  }

  spawnBoss(type, at) { return this.create(type, at.x, at.z); }

  nextSpawnPoint() {
    // pick the spawn point farthest from the player among a few candidates (no spawning on top of Asta)
    const p = this.ctx.player.pos;
    let best = this.spawns[0], bestD = -1;
    for (let k = 0; k < 3; k++) {
      const s = this.spawns[(this.spawnIndex + k * 2) % this.spawns.length];
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d > bestD) { bestD = d; best = s; }
    }
    this.spawnIndex++;
    return best;
  }

  update(dt) {
    const dir = this.ctx.director;
    for (let i = dir.enemies.length - 1; i >= 0; i--) {
      const e = dir.enemies[i];
      e.update(dt);
      if (e.remove) this.despawn(e);
    }
    dir.separate();
    if (!this.active) return;
    this.timer -= dt;
    if (this.queue.length && this.timer <= 0 && dir.aliveCount < DIRECTOR.maxActive) {
      const s = this.nextSpawnPoint();
      this.create(this.queue.pop(), s.x + (Math.random() - 0.5) * 2, s.z + (Math.random() - 0.5) * 2);
      this.timer = 0.7;
    }
    if (!this.queue.length && dir.aliveCount === 0) {
      this.active = false;
      const cb = this.onClear; this.onClear = null; cb?.();
    }
  }

  despawn(e) {
    this.ctx.scene.remove(e.h.root);
    e.h.dispose?.();
    this.ctx.director.remove(e);
    this.ctx.combat.remove(e);
  }

  render(alpha, frameDt) { for (const e of this.ctx.director.enemies) e.render(alpha, frameDt); }
}
