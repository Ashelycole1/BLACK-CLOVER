// Hage townsfolk: ambient NPCs that make the village feel lived in. They wander and play in peace time,
// run to the church and cower when the fighting starts, and cheer after victory. Not combat targets.
// mood: 'peace' | 'danger' | 'cheer'  (set by main from the chapter flow)
import { spawnHumanoid } from '../characters/humanoid.js';
import { Animator, animParams } from '../characters/animator.js';
import { LOOKS } from '../data/characters/looks.js';
import { damp, lerpAngle } from '../util/math.js';
import { bodyDetail } from '../characters/farBody.js';

// [look, home x, home z, wander radius, behaviour] per arena
const CASTS = {};
CASTS.hage = [
  ['lily', -1.5, -10.6, 1.5, 'still'], // Sister Lily at the church door
  ['yuno', -4.6, -17.4, 0, 'watch'], // Yuno by the bell tower, watching Asta
  ['orphanBoy', 7, 6, 2.6, 'circle'], // kids playing tag around the well
  ['orphanGirl', 3, 4, 2.6, 'circle'],
  ['villagerMan', 12, -3, 3.5, 'wander'],
  ['villagerWoman', -11, 3.5, 3, 'wander'],
  ['villagerMan', -9, 18, 3, 'wander'],
];
CASTS.sosshi = [ // Sosshi's villagers, terrorised by Heath's men
  ['villagerMan', -13, 8, 2.5, 'wander'], ['villagerWoman', 12, 7, 2.5, 'wander'], ['orphanGirl', -6, 13, 2, 'circle'], ['villagerMan', 8, -12, 2, 'wander'],
];
CASTS.exam = [ // the captains and fellow examinees watching the duel round from the ring's edge
  ['yami', -9, 15.5, 0, 'watch'], ['yuno', 9, 15.5, 0, 'watch'], ['noelle', 11.5, 14, 0, 'watch'],
  ['villagerMan', -12, 13.5, 0, 'still'], ['villagerWoman', -6.5, 16.5, 0, 'still'],
];
const SHELTERS = {
  exam: [[-9, 15.5], [9, 15.5], [11.5, 14], [-12, 13.5], [-6.5, 16.5]], // examinees stay put in the stands
  hage: [[-2.5, -11.2], [1.6, -11.4], [-4, -11.6], [3, -11], [-1, -12], [0.5, -11.9], [-3, -12.3]],
  sosshi: [[-2, -15.5], [2, -15.5], [-3.5, -16.2], [3.2, -16]],
};

export class Villagers {
  constructor(scene, world, player, arena = 'hage') {
    this.world = world; this.player = player; this.mood = 'peace'; this.time = 0;
    const SHELTER = SHELTERS[arena] || SHELTERS.hage;
    this.list = (CASTS[arena] || []).map(([look, x, z, r, kind], i) => {
      const h = spawnHumanoid(LOOKS[look], look);
      scene.add(h.root);
      const p = animParams();
      return { h, anim: new Animator(h), p, home: { x, z }, r, kind, pos: { x, z }, yaw: Math.PI, target: null, wait: Math.random() * 3, phase: i * 1.7, speed: 0, shelter: SHELTER[i % SHELTER.length] };
    });
  }

  setMood(m) { if (m !== this.mood) { this.mood = m; for (const v of this.list) { v.target = null; v.wait = Math.random() * 0.6; } } }

  update(dt) {
    this.time += dt;
    for (const v of this.list) {
      let tx = null, tz = null, run = false;
      if (this.mood === 'danger' && v.kind !== 'watch') { [tx, tz] = v.shelter; run = true; }
      else if (v.kind === 'circle') { const a = this.time * 0.9 + v.phase; tx = v.home.x + Math.cos(a) * v.r; tz = v.home.z + Math.sin(a) * v.r; run = true; }
      else if (v.kind === 'wander') {
        if (!v.target && (v.wait -= dt) <= 0) {
          const a = Math.random() * Math.PI * 2, r = Math.random() * v.r;
          v.target = { x: v.home.x + Math.cos(a) * r, z: v.home.z + Math.sin(a) * r };
        }
        if (v.target) { tx = v.target.x; tz = v.target.z; }
      }
      let speed = 0;
      if (tx !== null) {
        const dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz);
        if (d > 0.15) {
          speed = run ? (v.kind === 'circle' ? 3.2 : 4.6) : 1.3;
          const step = Math.min(d, speed * dt);
          v.pos.x += dx / d * step; v.pos.z += dz / d * step;
          v.yaw = lerpAngle(v.yaw, Math.atan2(dx, dz), damp(8, dt));
          this.world.resolveCircle(v.pos, 0.3, 0, 1.6, 0.4);
        } else if (v.kind === 'wander') { v.target = null; v.wait = 2 + Math.random() * 4; }
      }
      // face Asta when standing still (Yuno watches him the whole time)
      if (speed === 0 && (v.kind === 'watch' || v.kind === 'still' || this.mood !== 'peace')) {
        const p = this.player.pos;
        v.yaw = lerpAngle(v.yaw, Math.atan2(p.x - v.pos.x, p.z - v.pos.z), damp(3, dt));
      }
      v.speed += (speed - v.speed) * damp(8, dt);
      const a = v.p;
      a.speed = v.speed; a.walkSpeed = 1.5; a.sprintSpeed = 4.6; a.grounded = true;
      if (this.mood === 'danger' && speed === 0 && v.kind !== 'watch') { a.action = 'cower'; a.actionU = 0.5; } // crouched, arms over the head
      else if (this.mood === 'cheer') { a.action = 'cast'; a.actionU = 0.4 + Math.abs(Math.sin(this.time * 4 + v.phase)) * 0.3; }
      else a.action = null;
      // little hop while cheering
      const crouch = a.action === 'cower' ? -0.42 * v.h.scale : 0; // drop the hips so crouched feet stay on the ground
      v.h.root.position.set(v.pos.x, this.mood === 'cheer' ? Math.max(0, Math.sin(this.time * 7 + v.phase)) * 0.25 : crouch, v.pos.z);
      v.h.root.rotation.y = v.yaw;
    }
  }

  /** People further than 34 m are not drawn or animated. */
  render(frameDt) {
    const p = this.player.pos;
    for (const v of this.list) { const d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z), on = v.h.root.visible = d < 34; if (on) { bodyDetail(v.h, d); v.anim.update(frameDt, v.p); } }
  }
}
