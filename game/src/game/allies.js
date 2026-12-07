// Squad allies (canon: Magna and Noelle go with Asta to Sosshi). They follow Asta, keep a casting distance in fights,
// and fire canon spells at the nearest enemy (projectiles on the player team). Not combat targets: they can't die.
import { spawnHumanoid } from '../characters/humanoid.js';
import { Animator, animParams } from '../characters/animator.js';
import { LOOKS } from '../data/characters/looks.js';
import { damp, lerpAngle } from '../util/math.js';

export const ALLY_SPELLS = {
  magna: { name: 'Exploding Fireball', interval: 2.6, damage: 10, speed: 13, radius: 0.35, color: 0xff7a2e, circle: '#ff9a4a' },
  noelle: { name: "Sea Dragon's Waterball", interval: 3.2, damage: 9, speed: 11, radius: 0.45, color: 0x4fb6ff, circle: '#7fd0ff' },
};

export class Allies {
  constructor(scene, ctx, ids) {
    this.ctx = ctx; this.list = [];
    ids.forEach((id, i) => {
      const h = spawnHumanoid(LOOKS[id], id);
      scene.add(h.root);
      const p = ctx.player.pos;
      this.list.push({ id, h, anim: new Animator(h), p: animParams(), pos: { x: p.x + (i ? 2 : -2), z: p.z + 2 }, yaw: Math.PI,
        side: i ? 1 : -1, cd: 1.5 + i, castT: 0, speed: 0, spell: ALLY_SPELLS[id] });
    });
  }

  nearestEnemy(a) {
    let best = null, bd = 26; // whole-arena reach: allies support Asta wherever the fight is
    for (const e of this.ctx.director.enemies) {
      if (!e.alive || e.fsm.is('spawn')) continue;
      const d = Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  update(dt, active = true) {
    const pl = this.ctx.player.pos, yaw = this.ctx.player.yaw;
    for (const a of this.list) {
      const target = active ? this.nearestEnemy(a) : null;
      // formation: behind-left / behind-right of Asta; in fights, a ring at casting range around him
      const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      let tx = pl.x - fx * 2.2 + rx * a.side * 2.2, tz = pl.z - fz * 2.2 + rz * a.side * 2.2;
      if (target) { tx = pl.x + rx * a.side * 4; tz = pl.z + rz * a.side * 4; }
      const dx = tx - a.pos.x, dz = tz - a.pos.z, d = Math.hypot(dx, dz);
      let speed = 0;
      if (d > 0.4 && a.castT <= 0) {
        speed = Math.min(d * 2.5, d > 6 ? 8 : 5);
        a.pos.x += dx / d * speed * dt; a.pos.z += dz / d * speed * dt;
        this.ctx.world.resolveCircle(a.pos, 0.35, 0, 1.7, 0.4);
        a.yaw = lerpAngle(a.yaw, Math.atan2(dx, dz), damp(8, dt));
      }
      a.speed += (speed - a.speed) * damp(8, dt);
      if (target) a.yaw = lerpAngle(a.yaw, Math.atan2(target.pos.x - a.pos.x, target.pos.z - a.pos.z), damp(6, dt));
      // casting
      a.cd -= dt;
      if (a.castT > 0) a.castT -= dt;
      if (target && a.cd <= 0) {
        a.cd = a.spell.interval * (0.85 + Math.random() * 0.3); a.castT = 0.55;
        const s = a.spell, hx = a.pos.x + Math.sin(a.yaw) * 0.7, hz = a.pos.z + Math.cos(a.yaw) * 0.7;
        const tdx = target.pos.x - hx, tdz = target.pos.z - hz, td = Math.hypot(tdx, tdz) || 1;
        this.ctx.fx?.magicCircle(hx, 1.3, hz, 0.45, s.circle, 0.6, false, a.yaw);
        this.ctx.projectiles.fire({ team: 'player', x: hx, y: 1.3, z: hz, vx: tdx / td * s.speed, vz: tdz / td * s.speed,
          radius: s.radius, life: 2.5, damage: s.damage, knock: 3, spell: false, color: s.color, attr: a.id === 'magna' ? 'fire' : 'water' });
      }
      const ap = a.p;
      ap.speed = a.speed; ap.walkSpeed = 4; ap.sprintSpeed = 8; ap.grounded = true;
      ap.action = a.castT > 0 ? 'cast' : null; ap.actionU = a.castT > 0 ? 1 - a.castT / 0.55 : 0;
      a.h.root.position.set(a.pos.x, 0, a.pos.z); a.h.root.rotation.y = a.yaw;
    }
  }

  render(dt) { for (const a of this.list) a.anim.update(dt, a.p); }
}
