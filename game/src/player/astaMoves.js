// Asta's combat states: Demon-Slayer combo, Anti Magic slash, four gauge skills, Black Asta.
// Each state is { enter?, update(dt) -> next? , exit? } called with `this` = Player (see player.js).
import { ASTA_COMBO, ANTI_MAGIC_SLASH, ASTA_SKILLS, GAUGE } from '../data/skills/asta.js';
import { newAttackId } from '../combat/combat.js';
import { emit, EVENTS } from '../core/events.js';

const ANTI = 0xe8ffe8, BLACK = 0x0b0b0f;
const _o = { x: 0, y: 0, z: 0 };

function origin(p, ahead = 0, y = 1.0) {
  _o.x = p.pos.x + Math.sin(p.yaw) * ahead; _o.y = p.pos.y + y; _o.z = p.pos.z + Math.cos(p.yaw) * ahead;
  return _o;
}

function hit(p, damage, knock, heavy = false) {
  const b = p.blackScale();
  return { attackId: p.attackId, team: 'player', damage: Math.round(damage * b.damage), knock, heavy, attr: 'antiMagic', antiMagic: true };
}

/** Landed hits / cut spells feed the gauge and the camera. */
function feedback(p, hits, cuts, heavy) {
  if (hits) { p.gauge.gain(GAUGE.onHit * hits); p.cam?.shake(heavy ? 0.14 : 0.07, heavy ? 0.13 : 0.08); }
  if (cuts) { p.gauge.gain(GAUGE.onCut * cuts); p.cam?.shake(0.06, 0.08); }
}

export const MOVE_STATES = {
  attack: {
    enter() {
      this.combo = ASTA_COMBO[this.comboStep];
      this.attackId = newAttackId();
      this.hitDone = false;
      this.faceYaw(this.aimYaw());
      if (this.combo.stamina) this.stamina.spend(this.combo.stamina);
      this.anim.action = this.combo.anim;
      emit(EVENTS.PLAYER_SWING, this.comboStep);
    },
    update(dt) {
      const c = this.combo, t = this.fsm.time, total = c.windup + c.active + c.recover;
      const lunge = t < c.windup + c.active ? c.lunge * (1 - t / (c.windup + c.active)) : 0;
      this.ctrl.setHorizontal(Math.sin(this.yaw) * lunge, Math.cos(this.yaw) * lunge);
      if (!this.hitDone && t >= c.windup) {
        this.hitDone = true;
        const b = this.blackScale(), range = c.range * b.range;
        const o = origin(this, 0, 1.0);
        const hits = this.combat.arc(o, this.yaw, range, c.arc, hit(this, c.damage, c.knock, c.heavy));
        const cuts = this.projectiles.cutInArc(o, this.yaw, range, c.arc); // the blade itself eats magic
        feedback(this, hits, cuts, c.heavy);
        this.fx?.slash(o.x, o.y + (c.trail === 'vertical' ? 0.3 : 0.1), o.z, this.yaw, range * 0.9, c.trail === 'vertical', true, c.trail === 'flatRev');
        if (c.heavy) {
          this.vfx.ring(this.pos.x + Math.sin(this.yaw) * 1.6, this.pos.z + Math.cos(this.yaw) * 1.6, 2.2, ANTI, 0.3);
          this.fx?.dust(this.pos.x + Math.sin(this.yaw) * 1.6, this.pos.z + Math.cos(this.yaw) * 1.6, 6, 1.1);
          this.fx?.spell.crack(this.pos.x + Math.sin(this.yaw) * 1.6, this.pos.z + Math.cos(this.yaw) * 1.6, 1.7); this.fx?.spell.debris(this.pos.x + Math.sin(this.yaw) * 1.6, this.pos.z + Math.cos(this.yaw) * 1.6, 9, 3.6);
          if (hits) { this.fx?.flash(0.22); this.cam?.kick?.(-5, 0.22); }
        }
      }
      this.anim.actionU = Math.min(1, t / total);
      const canChain = t >= c.windup + c.active * 0.5;
      if (canChain && this.comboStep < ASTA_COMBO.length - 1 && this.consume('attack')) {
        this.comboStep++; this.fsm.restart('attack'); return undefined;
      }
      if (t >= c.windup + c.active) { const n = this.cancelInto(); if (n) return n; }
      if (t >= total) { this.comboStep = 0; return 'idle'; }
    },
    exit(next) { if (next !== 'attack') this.anim.action = null; },
  },

  slash: { // Anti Magic slash: 180 ms window that destroys spells
    enter() {
      const s = ANTI_MAGIC_SLASH;
      this.stamina.spend(s.stamina);
      this.attackId = newAttackId();
      this.faceYaw(this.aimYaw());
      this.anim.action = s.anim;
      this.slashCut = 0;
      if (this.rootedT > 0) { this.rootedT = 0; emit(EVENTS.ROOT_BROKEN); } // the blade cuts chain binds too
      emit(EVENTS.PLAYER_SWING, -1);
    },
    update(dt) {
      const s = ANTI_MAGIC_SLASH, t = this.fsm.time, b = this.blackScale();
      this.ctrl.steer(dt, 0, 0, 0);
      if (t >= s.activeStart && t <= s.activeEnd) {
        const o = origin(this, 0, 1.0);
        const cuts = this.projectiles.cutInArc(o, this.yaw, s.range * b.range, s.arc);
        const hits = this.combat.arc(o, this.yaw, s.range * b.range, s.arc, hit(this, s.damage, s.knock));
        feedback(this, hits, cuts, false);
        if (t - dt < s.activeStart) this.fx?.slash(o.x, o.y + 0.15, o.z, this.yaw, s.range * b.range * 0.95, false, true);
      }
      this.anim.actionU = Math.min(1, t / s.duration);
      if (t >= s.activeEnd) { const n = this.cancelInto(); if (n) return n; }
      if (t >= s.duration) return 'idle';
    },
    exit() { this.anim.action = null; },
  },

  skill: {
    enter() {
      const k = this.skill;
      this.attackId = newAttackId();
      this.skillFlags = 0;
      this.faceYaw(this.aimYaw());
      this.anim.action = k.anim;
      if (k.id === 'blackMeteorite') {
        this.ctrl.vel.y = k.leapVelocity; this.ctrl.grounded = false;
        this.fx?.spell.gust(this.pos.x, this.pos.y, this.pos.z, 1.5, 4.6, 0.75); this.vfx?.ring(this.pos.x, this.pos.z, 2.6, 0xcfeaf2, 0.4); this.fx?.dust(this.pos.x, this.pos.z, 8, 1.2); this.cam?.kick?.(7, 0.5);
      }
      emit(EVENTS.PLAYER_SKILL, k.id);
    },
    update(dt) {
      const k = this.skill, t = this.fsm.time, b = this.blackScale();
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      this.anim.actionU = Math.min(1, t / k.duration);
      this.anim.spin = 0;
      switch (k.id) {
        case 'bullThrust': {
          if (t >= k.dashStart && t <= k.dashEnd) {
            if (t - dt < k.dashStart) { this.fx?.speedLines(0.45); this.fx?.dust(this.pos.x, this.pos.z, 9, 1.3); this.fx?.spell.rush(this.pos, this.yaw, k.dashEnd - k.dashStart + 0.12, this.fx.hot); this.fx?.spell.crack(this.pos.x, this.pos.z, 1.3); this.cam?.kick?.(12, 0.45); }
            const v = k.distance / (k.dashEnd - k.dashStart);
            this.ctrl.setHorizontal(fx * v, fz * v);
            const o = origin(this, 0.7, 1.0);
            feedback(this, this.combat.sphere(o, k.radius * b.range, hit(this, k.damage, k.knock, true)),
              this.projectiles.cutInSphere(o, k.radius * b.range), true);
            this.vfx.burst(o.x, o.y, o.z, 2, ANTI, 1.5, 0.25, 0.3, 0, 0);
          } else this.ctrl.steer(dt, 0, 0, 0);
          break;
        }
        case 'blackSlash': {
          this.ctrl.steer(dt, 0, 0, 0);
          if (!this.skillFlags && t >= k.release) {
            this.skillFlags = 1;
            const o = origin(this, 0.8, 1.0);
            this.projectiles.fire({ wave: true, team: 'player', x: o.x, y: o.y, z: o.z, vx: fx * k.speed, vz: fz * k.speed,
              life: (k.range * b.range) / k.speed, radius: k.radius * b.range, damage: Math.round(k.damage * b.damage),
              knock: k.knock, pierce: true, spell: false, color: BLACK });
            this.fx?.slash(o.x, o.y + 0.1, o.z, this.yaw, 2.2, true, true); this.fx?.spell.gust(this.pos.x, this.pos.y, this.pos.z, 1.1, 1.8, 0.4, 0xe6ff9a);
            this.cam?.shake(0.08, 0.12); this.cam?.kick?.(5, 0.25);
          }
          break;
        }
        case 'blackHurricane': {
          this.ctrl.steer(dt, this.wish.x, this.wish.z, this.d.move.walkSpeed * 0.45);
          this.anim.spin = Math.min(1, t / (k.duration * 0.85)) * k.spins * Math.PI * 2;
          const o = origin(this, 0, 1.0), r = k.radius * b.range;
          feedback(this, 0, this.projectiles.cutInSphere(o, r), false);
          for (let i = 0; i < k.ticks.length; i++) {
            if (!(this.skillFlags & (1 << i)) && t >= k.ticks[i]) {
              this.skillFlags |= 1 << i;
              this.attackId = newAttackId();
              feedback(this, this.combat.sphere(o, r, hit(this, k.damage, k.knock)), 0, false);
              this.vfx.ring(o.x, o.z, r, ANTI, 0.3, 0.9);
              this.fx?.slash(o.x, o.y, o.z, this.yaw + i * Math.PI, r * 0.8, false, true, i % 2 === 1);
              this.fx?.spell.gust(o.x, this.pos.y, o.z, r * 0.62, 2.8, 0.45, this.fx.hot);
              this.vfx.burst(o.x, o.y, o.z, 18, ANTI, 6, 0.35, 0.3, 0, 0.2);
            }
          }
          break;
        }
        case 'blackMeteorite': {
          if (t < k.slamAt) this.ctrl.steer(dt, fx, fz, k.forward);
          else if (!(this.skillFlags & 1)) { this.fx?.spell.rush(this.pos, this.yaw, 0.3, this.fx.hot); this.cam?.kick?.(9, 0.35); this.skillFlags |= 1; this.ctrl.vel.y = -24; this.ctrl.setHorizontal(0, 0); }
          if ((this.skillFlags & 1) && !(this.skillFlags & 2) && this.ctrl.grounded) {
            this.skillFlags |= 2;
            const o = origin(this, 0.6, 0.5), r = k.radius * b.range;
            feedback(this, this.combat.sphere(o, r, hit(this, k.damage, k.knock, true)), this.projectiles.cutInSphere(o, r), true);
            this.fx?.slam(o.x, o.z, r);
            this.vfx.burst(o.x, this.pos.y + 0.2, o.z, 40, ANTI, 8, 0.6, 0.35, 10, 3);
            this.cam?.shake(0.3, 0.15);
            this.fx?.flash(0.35); this.cam?.kick?.(-8, 0.35);
          }
          break;
        }
      }
      if (t >= k.duration && (this.ctrl.grounded || k.id !== 'blackMeteorite')) return 'idle';
    },
    exit() { this.anim.action = null; this.anim.spin = 0; this.skill = null; },
  },
};

export { ASTA_SKILLS };
