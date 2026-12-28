// Enemy base: movement, hits, stagger, death + AI state machines for melee thugs and rogue casters.
// Boss behaviour lives in revchi.js (extends this). States follow COMBAT doc:
// spawn -> chase/kite -> telegraph -> attack -> recover -> (stagger) -> dead.
import { StateMachine } from '../util/stateMachine.js';
import { damp, lerpAngle } from '../util/math.js';
import { emit, EVENTS } from '../core/events.js';
import { newAttackId } from '../combat/combat.js';

const _pt = { x: 0, y: 0, z: 0 };

export class Enemy {
  constructor(type, data, ctx, h, animator, anim) {
    this.type = type; this.d = data; this.ctx = ctx;
    this.h = h; this.animator = animator; this.anim = anim;
    anim.walkSpeed = 3; anim.sprintSpeed = 6;
    this.team = 'enemy'; this.radius = data.radius; this.alive = true; this.lastAttackId = 0;
    this.hp = this.maxHp = data.hp;
    this.shield = 0;
    this.pos = { x: 0, y: 0, z: 0 }; this.prev = { x: 0, y: 0, z: 0 };
    this.vel = { x: 0, z: 0 };
    this.yaw = 0; this.prevYaw = 0;
    this.flashT = 0; this.cooldown = 1 + Math.random(); this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.decal = null; this.attackId = 0; this.removeAfter = 2.5;
    this.fsm = new StateMachine(this, this.states(), 'spawn');
  }

  states() { return this.d.kind === 'caster' ? { ...BASE, ...CASTER } : { ...BASE, ...MELEE }; }

  place(x, z) {
    this.pos.x = this.prev.x = x; this.pos.z = this.prev.z = z;
    const p = this.ctx.player.pos;
    this.yaw = this.prevYaw = Math.atan2(p.x - x, p.z - z);
  }

  get player() { return this.ctx.player; }
  distToPlayer() { const p = this.player.pos; return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
  yawToPlayer() { const p = this.player.pos; return Math.atan2(p.x - this.pos.x, p.z - this.pos.z); }
  turnTo(yaw, rate, dt) { this.yaw = lerpAngle(this.yaw, yaw, damp(rate, dt)); }

  /** Steer horizontal velocity toward a direction (unit) at speed. */
  steer(dx, dz, speed, dt, accel = 14) {
    const k = damp(accel, dt);
    this.vel.x += (dx * speed - this.vel.x) * k; this.vel.z += (dz * speed - this.vel.z) * k;
  }

  pointAhead(dist) {
    _pt.x = this.pos.x + Math.sin(this.yaw) * dist; _pt.y = this.pos.y + 1.0; _pt.z = this.pos.z + Math.cos(this.yaw) * dist;
    return _pt;
  }

  receiveHit(h) {
    if (!this.alive || this.fsm.is('spawn')) return false;
    let dmg = Math.max(1, Math.round(this.ctx.combat.damage(h.damage, h.attr, this.d.attr) * this.damageTakenScale()));
    if (this.shield > 0) {
      if (h.antiMagic) { this.breakShield(); } else { const a = Math.min(this.shield, dmg); this.shield -= a; dmg -= a; }
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.flashT = 0.1;
    const k = (h.knock || 0) * (1 - (this.d.knockResist || 0));
    this.vel.x = h.nx * k; this.vel.z = h.nz * k;
    this.ctx.vfx.burst(this.pos.x, 1.1, this.pos.z, h.heavy ? 14 : 8, 0xfff2c0, 4, 0.3, 0.2, 6, 1);
    if (this.hp <= 0) { this.die(); return dmg; }
    if (!this.superArmor()) this.fsm.set('stagger');
    return dmg;
  }

  superArmor() { return false; }
  damageTakenScale() { return 1; }
  breakShield() { this.shield = 0; }

  die() {
    this.alive = false;
    this.ctx.director.release(this);
    if (this.decal) { this.decal.visible = false; this.decal = null; }
    this.ctx.vfx.cancelTelegraphs(this);
    this.fsm.set('dead');
  }

  update(dt) {
    this.prev.x = this.pos.x; this.prev.z = this.pos.z; this.prevYaw = this.yaw;
    if (this.flashT > 0) this.flashT -= dt;
    if (this.cooldown > 0) this.cooldown -= dt;
    this.fsm.update(dt);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    if (!this.alive) { this.vel.x *= 0.9; this.vel.z *= 0.9; }
    this.ctx.world.resolveCircle(this.pos, this.radius, this.pos.y, 1.8, 0.3);
    this.pos.y = this.ctx.world.floor?.(this.pos.x, this.pos.z) ?? 0;
  }

  /** Melee strike at `reach` in front: hits the player if inside `radius`. */
  strike(a) {
    this.attackId = newAttackId();
    const pt = this.pointAhead(a.reach);
    this.ctx.combat.sphere(pt, a.radius, { attackId: this.attackId, team: 'enemy', damage: a.damage, knock: a.knock, attr: this.d.attr });
    this.ctx.vfx.burst(pt.x, 0.8, pt.z, 6, 0xc8b8a0, 3, 0.3, 0.25, 6, 1);
    emit(EVENTS.ENEMY_ATTACK, this, 'melee');
  }

  render(alpha, frameDt) {
    const r = this.h.root;
    r.position.set(this.prev.x + (this.pos.x - this.prev.x) * alpha, this.pos.y, this.prev.z + (this.pos.z - this.prev.z) * alpha);
    r.rotation.y = lerpAngle(this.prevYaw, this.yaw, alpha);
    const st = this.fsm.name, a = this.anim;
    a.speed = st === 'chase' || st === 'kite' ? Math.hypot(this.vel.x, this.vel.z) : 0;
    a.dead = st === 'dead' ? Math.min(1, this.fsm.time / 0.45) : 0;
    if (st === 'stagger') { a.action = 'hurt'; a.actionU = Math.min(1, this.fsm.time / this.d.stagger); }
    this.animator.update(frameDt, a);
    this.h.flash(this.flashT > 0 ? 0.9 : 0);
    // spawn: rise out of the ground; death: sink after falling
    // spawn: rise from the ground; death: minions sink after falling, bosses stay down (no half-buried body)
    const sink = st === 'dead' && this.d.kind !== 'boss' ? -Math.min(1.8, Math.max(0, this.fsm.time - 1.2) * 0.8) : 0;
    r.position.y = st === 'spawn' ? -1.6 * (1 - Math.min(1, this.fsm.time / 0.6)) : sink;
  }
}

// ---- shared states (this = Enemy) ----
export const BASE = {
  spawn: {
    enter() { this.ctx.fx?.magicCircle(this.pos.x, 0, this.pos.z, 1.5, '#b36bff', 0.9); this.ctx.fx?.spell.gust(this.pos.x, this.pos.y, this.pos.z, 1.1, 2.6, 0.8, 0xb98cff); this.ctx.vfx.ring(this.pos.x, this.pos.z, 1.6, 0x9b59d0, 0.6); this.ctx.vfx.burst(this.pos.x, 0.3, this.pos.z, 14, 0x9b59d0, 3, 0.6, 0.3, -1, 2); },
    update() { if (this.fsm.time >= 0.6) return this.d.kind === 'caster' ? 'kite' : 'chase'; },
  },
  stagger: {
    enter() { this.ctx.director.release(this); this.ctx.vfx.cancelTelegraphs(this); this.anim.action = null; },
    update(dt) {
      this.vel.x *= 0.88; this.vel.z *= 0.88;
      if (this.fsm.time >= this.d.stagger) return this.d.kind === 'caster' ? 'kite' : 'chase';
    },
    exit() { this.anim.action = null; },
  },
  dead: {
    enter() { this.anim.action = null; },
    update() { if (this.fsm.time >= this.removeAfter) this.remove = true; },
  },
};

const MELEE = {
  chase: {
    update(dt) {
      const p = this.player.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      const a = this.d.attack;
      this.turnTo(Math.atan2(dx, dz), 8, dt);
      if (!this.player.alive) { this.steer(0, 0, 0, dt); return; }
      // ask for an attack token when entering engage range; with it close in, without it circle
      const engage = d < 4 && this.cooldown <= 0 && this.ctx.director.request(this, 'melee');
      if (engage && d <= a.range) return 'telegraph';
      if (d < 4 && !engage) {
        const out = d < 2.8 ? -0.6 : 0; // keep a respectful ring around the player
        this.steer(-dz / d * this.strafeDir + dx / d * out, dx / d * this.strafeDir + dz / d * out, this.d.speed * 0.5, dt);
      } else this.steer(dx / d, dz / d, d > a.range * 0.8 ? this.d.speed : 0, dt);
    },
  },
  telegraph: {
    enter() {
      const a = this.d.attack;
      const pt = this.pointAhead(a.reach);
      this.decal = this.ctx.vfx.telegraph(pt.x, pt.z, a.radius, a.telegraph, this);
      this.anim.action = a.anim;
    },
    update(dt) {
      const a = this.d.attack, t = this.fsm.time;
      this.steer(0, 0, 0, dt);
      if (t < a.telegraph * 0.6) this.turnTo(this.yawToPlayer(), 6, dt); // commits after 60%
      const pt = this.pointAhead(a.reach);
      if (this.decal) this.decal.position.set(pt.x, 0.04, pt.z);
      this.anim.actionU = (t / a.telegraph) * 0.6;
      if (t >= a.telegraph) return 'attack';
    },
  },
  attack: {
    enter() { this.strike(this.d.attack); this.decal = null; },
    update(dt) {
      const a = this.d.attack;
      this.anim.actionU = 0.6 + Math.min(0.4, (this.fsm.time / (a.active + a.recover)) * 0.4);
      if (this.fsm.time >= a.active) return 'recover';
    },
  },
  recover: {
    update(dt) {
      this.steer(0, 0, 0, dt);
      if (this.fsm.time >= this.d.attack.recover) { this.ctx.director.release(this); this.cooldown = 0.6 + Math.random() * 0.8; return 'chase'; }
    },
    exit() { this.anim.action = null; },
  },
};

const CASTER = {
  kite: {
    update(dt) {
      const p = this.player.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      this.turnTo(Math.atan2(dx, dz), 6, dt);
      let mx = -dz / d * this.strafeDir * 0.6, mz = dx / d * this.strafeDir * 0.6;
      if (d < this.d.keepMin) { mx -= dx / d; mz -= dz / d; } else if (d > this.d.keepMax) { mx += dx / d; mz += dz / d; }
      const l = Math.hypot(mx, mz) || 1;
      this.steer(mx / l, mz / l, this.d.speed, dt);
      if (Math.random() < 0.004) this.strafeDir *= -1;
      if (this.player.alive && this.cooldown <= 0 && d < this.d.keepMax + 4 && this.ctx.director.request(this, 'caster')) return 'telegraph';
    },
  },
  telegraph: {
    enter() {
      this.anim.action = this.d.attack.anim;
      const a = this.d.attack, hand = this.pointAhead(0.75);
      this.ctx.fx?.magicCircle(this.pos.x, 0, this.pos.z, 1.1, '#b36bff', a.telegraph + 0.35); // grimoire circle at the feet
      this.ctx.fx?.magicCircle(hand.x, 1.3, hand.z, 0.45, '#d7a8ff', a.telegraph + 0.2, false, this.yaw); // and in front of the hand
    },
    update(dt) {
      const a = this.d.attack, t = this.fsm.time;
      this.steer(0, 0, 0, dt);
      this.turnTo(this.yawToPlayer(), 8, dt);
      this.anim.actionU = Math.min(0.5, (t / a.telegraph) * 0.5);
      const hand = this.pointAhead(0.6);
      if (Math.random() < 0.6) this.ctx.vfx.burst(hand.x, 1.35, hand.z, 1, a.color, 1.2, 0.3, 0.25, 0, 0.3);
      if (t >= a.telegraph) return 'attack';
    },
  },
  attack: {
    enter() {
      const a = this.d.attack, p = this.player, hand = this.pointAhead(0.7);
      // lead the target a little so strafing in a straight line isn't free
      const tx = p.pos.x + p.ctrl.vel.x * 0.35, tz = p.pos.z + p.ctrl.vel.z * 0.35;
      const dx = tx - hand.x, dz = tz - hand.z, d = Math.hypot(dx, dz) || 1;
      this.ctx.projectiles.fire({ team: 'enemy', x: hand.x, y: 1.3, z: hand.z, vx: dx / d * a.speed, vz: dz / d * a.speed,
        radius: a.projRadius, life: a.life, damage: a.damage, knock: 3, color: a.color });
      emit(EVENTS.ENEMY_ATTACK, this, 'cast');
    },
    update() { this.anim.actionU = 0.5 + Math.min(0.5, this.fsm.time / 0.6); if (this.fsm.time >= this.d.attack.recover) return 'recover'; },
  },
  recover: {
    update(dt) {
      this.ctx.director.release(this);
      this.cooldown = this.d.attack.interval * (0.8 + Math.random() * 0.4);
      return 'kite';
    },
    exit() { this.anim.action = null; },
  },
};
