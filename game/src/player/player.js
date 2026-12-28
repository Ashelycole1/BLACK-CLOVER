// Player entity (Asta): locomotion states, combat states (astaMoves.js), stamina, Anti Magic gauge,
// skill cooldowns, Black Asta, input buffering, and interpolated rendering through the animator.
// Reads ONLY the action state (ADR-006).
import { PlayerController } from './playerController.js';
import { Stamina } from './stamina.js';
import { MOVE_STATES, ASTA_SKILLS } from './astaMoves.js';
import { AntiMagicGauge } from '../magic/antiMagicGauge.js';
import { GAUGE, BLACK_ASTA } from '../data/skills/asta.js';
import { StateMachine } from '../util/stateMachine.js';
import { damp, lerpAngle } from '../util/math.js';
import { emit, EVENTS } from '../core/events.js';

const BUFFERED = ['jump', 'dodge', 'attack', 'antiMagicSlash', 'cast1', 'cast2', 'cast3', 'cast4', 'transform'];
const NO_BLACK = { range: 1, damage: 1, move: 1 };
const BLACK = { range: BLACK_ASTA.rangeScale, damage: BLACK_ASTA.damageScale, move: BLACK_ASTA.moveScale };

export class Player {
  /** ctx: { world, combat, projectiles, vfx, cam } (combat-related entries optional for tests) */
  constructor(data, ctx, humanoid, animator, animParams) {
    this.d = data;
    this.ctrl = new PlayerController(data, ctx.world);
    this.stamina = new Stamina(data.stamina);
    this.gauge = new AntiMagicGauge(GAUGE, BLACK_ASTA);
    this.combat = ctx.combat; this.projectiles = ctx.projectiles; this.vfx = ctx.vfx; this.cam = ctx.cam; this.fx = ctx.fx;
    this.h = humanoid; this.animator = animator; this.anim = animParams;
    if (this.anim) { this.anim.walkSpeed = data.move.walkSpeed; this.anim.sprintSpeed = data.move.sprintSpeed; this.anim.weaponStance = 'sword'; }
    this.hp = data.maxHp;
    this.team = 'player'; this.radius = data.body.radius; this.alive = true; this.lastAttackId = 0;
    this.yaw = 0; this.prevYaw = 0;
    this.prev = { x: 0, y: 0, z: 0 };
    this.wish = { x: 0, z: 0, mag: 0 };
    this.dodgeDir = { x: 0, z: 1 };
    this.invulnerable = false; this.sprinting = false; this.rootedT = 0; this.hurtT = 0; this.flashT = 0;
    this.buffer = { name: null, t: 0 };
    this.comboStep = 0; this.combo = null; this.skill = null; this.attackId = 0;
    this.cooldowns = [0, 0, 0, 0];
    this.skills = ASTA_SKILLS;
    this.lockTarget = null; this.assistTargets = null; // set by main (lock-on + soft aim)
    this.input = null;
    this.fsm = new StateMachine(this, { ...LOCO_STATES, ...MOVE_STATES }, 'idle', (n, o) => emit(EVENTS.PLAYER_STATE, n, o));
  }

  get pos() { return this.ctrl.pos; }
  get state() { return this.fsm.name; }
  blackScale() { return this.gauge.blackAsta ? BLACK : NO_BLACK; }

  spawn(p) {
    this.ctrl.teleport(p.x, p.y, p.z);
    this.yaw = this.prevYaw = p.yaw || 0;
    this.prev.x = p.x; this.prev.y = p.y; this.prev.z = p.z;
  }

  /** Always called (also during hit-stop) so quick presses are never lost. */
  captureInput(input, camYaw, dt) {
    this.input = input;
    const m = input.axis('move');
    const s = Math.sin(camYaw), c = Math.cos(camYaw);
    this.wish.x = -s * m.y + c * m.x;
    this.wish.z = -c * m.y - s * m.x;
    this.wish.mag = Math.hypot(m.x, m.y);
    for (const name of BUFFERED) if (input.pressed(name)) { this.buffer.name = name; this.buffer.t = this.d.inputBuffer; }
    if (this.buffer.name && (this.buffer.t -= dt) <= 0) this.buffer.name = null;
    if (input.released('jump')) this.ctrl.releaseJump();
  }

  /** Fixed update (skipped during hit-stop). */
  update(dt) {
    const p = this.ctrl.pos;
    this.prev.x = p.x; this.prev.y = p.y; this.prev.z = p.z;
    this.prevYaw = this.yaw;
    for (let i = 0; i < 4; i++) if (this.cooldowns[i] > 0) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
    if (this.rootedT > 0) this.rootedT = Math.max(0, this.rootedT - dt);
    if (this.slowT > 0) this.slowT = Math.max(0, this.slowT - dt);
    if (this.flashT > 0) this.flashT = Math.max(0, this.flashT - dt);
    const wasBlack = this.gauge.blackAsta;
    this.gauge.update(dt);
    if (wasBlack && !this.gauge.blackAsta) emit(EVENTS.BLACK_ASTA, false);
    if (this.alive && this.consume('transform') && this.gauge.transform()) { emit(EVENTS.BLACK_ASTA, true); this.cam?.shake(0.2, 0.15); this.fx?.flash(0.35); this.fx?.speedLines(0.9); this.fx?.slam(p.x, p.z, 3, 0xff5a3c); this.fx?.spell.gust(p.x, p.y, p.z, 2, 5, 0.9, 0xff8a5a); this.cam?.kick?.(14, 0.7); }

    this.fsm.update(dt);
    const fall = this.ctrl.vel.y, landed = this.ctrl.integrate(dt);
    if (landed) { const hard = fall < -11; emit(EVENTS.PLAYER_LAND); this.fx?.dust(p.x, p.z, hard ? 9 : 4, hard ? 1.2 : 0.7); if (hard) this.vfx?.ring(p.x, p.z, 1.8, 0xe8e2d4, 0.3); }
    if (!this.ctrl.grounded && this.fx && (this.airT = (this.airT ?? 0) - dt) <= 0) { this.airT = 0.07; this.vfx?.burst(p.x + (Math.random() - 0.5) * 0.7, p.y + 0.2 + Math.random() * 1.2, p.z + (Math.random() - 0.5) * 0.7, 1, 0xd6eef5, 0.4, 0.4, 0.18, 0, -this.ctrl.vel.y * 0.12); } // air slipping past
    if (this.sprinting && this.ctrl.grounded && this.fx && (this.stepT = (this.stepT ?? 0) - dt) <= 0) { this.stepT = 0.24; this.fx.dust(p.x, p.z, 1, 0.55); }
    this.stamina.update(dt, this.sprinting);
    if (this.gauge.blackAsta && this.vfx && Math.random() < 0.5) {
      this.vfx.burst(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.5 + Math.random(), p.z + (Math.random() - 0.5) * 0.6, 1, Math.random() < 0.5 ? 0xe8ffe8 : 0x445544, 1, 0.5, 0.3, -2, 0.5);
    }
  }

  consume(name) {
    if (this.buffer.name === name) { this.buffer.name = null; return true; }
    return false;
  }

  faceYaw(y) { this.yaw = y; }
  faceToward(x, z, dt) {
    if (x * x + z * z < 1e-4) return;
    this.yaw = lerpAngle(this.yaw, Math.atan2(x, z), damp(this.d.move.turnRate, dt));
  }

  /** Lock target > movement direction > soft aim at a close enemy in front > current facing. */
  aimYaw() {
    const p = this.pos;
    if (this.lockTarget?.alive) return Math.atan2(this.lockTarget.pos.x - p.x, this.lockTarget.pos.z - p.z);
    let best = null, bestD = 4.5;
    const steering = this.wish.mag > 0.1;
    const baseYaw = steering ? Math.atan2(this.wish.x, this.wish.z) : this.yaw;
    for (const t of this.assistTargets || []) {
      if (!t.alive || t.team === 'player') continue;
      const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz);
      // holding a direction: only assist inside that cone; standing still: nearest enemy anywhere
      if (d < bestD && (!steering || Math.abs(lerpAngle(0, Math.atan2(dx, dz) - baseYaw, 1)) < 1.1)) { best = t; bestD = d; }
    }
    return best ? Math.atan2(best.pos.x - p.x, best.pos.z - p.z) : baseYaw;
  }

  /** Shared action checks for grounded/neutral states. Returns a state name or undefined. */
  groundActions() {
    if (this.rootedT <= 0 && this.consume('jump') && this.ctrl.canJump()) { this.ctrl.jump(); emit(EVENTS.PLAYER_JUMP); return 'jump'; }
    return this.cancelInto();
  }

  /** Actions that may cancel the end of an attack (dodge, slash, skills, next attack). */
  cancelInto() {
    const b = this.buffer.name;
    if (!b) return undefined;
    if (b === 'dodge' && this.rootedT <= 0) {
      this.consume('dodge');
      if (this.stamina.spend(this.d.dodge.staminaCost)) return 'dodge';
      emit(EVENTS.STAMINA_EMPTY); return undefined;
    }
    if (b === 'antiMagicSlash') { this.consume(b); return 'slash'; }
    if (b === 'attack' && !this.fsm.is('attack')) { this.consume(b); this.comboStep = 0; return 'attack'; }
    if (b.startsWith('cast')) {
      this.consume(b);
      const slot = +b[4] - 1, k = this.skills[slot];
      if (!k) return undefined;
      if (this.cooldowns[slot] > 0 || !this.gauge.spend(k.cost)) { emit(EVENTS.SKILL_REFUSED, slot); return undefined; }
      this.cooldowns[slot] = k.cooldown;
      this.skill = k;
      return 'skill';
    }
    return undefined;
  }

  locomotion(dt) {
    const mv = this.d.move, bs = this.blackScale();
    if (this.rootedT > 0) { this.ctrl.steer(dt, 0, 0, 0); this.sprinting = false; return; }
    this.sprinting = this.input.down('sprint') && this.wish.mag > 0.1 && this.stamina.canSprint();
    const speed = (this.sprinting ? mv.sprintSpeed : mv.walkSpeed) * bs.move * (this.slowT > 0 ? 0.55 : 1);
    this.ctrl.steer(dt, this.wish.x, this.wish.z, speed);
    if (this.lockTarget?.alive && this.wish.mag > 0.1 && !this.sprinting) {
      this.faceToward(this.lockTarget.pos.x - this.pos.x, this.lockTarget.pos.z - this.pos.z, dt); // strafe while locked
    } else this.faceToward(this.ctrl.vel.x, this.ctrl.vel.z, dt);
  }

  /** Called by Combat when an enemy attack connects. Returns damage dealt or false. */
  receiveHit(h) {
    if (!this.alive) return false;
    if (this.invulnerable) {
      if (this.fsm.is('dodge')) { this.gauge.gain(GAUGE.onPerfectDodge); emit(EVENTS.PERFECT_DODGE); }
      return false;
    }
    const dmg = Math.max(1, Math.round(h.damage * (this.combat?.enemyDamageScale ?? 1)));
    this.hp = Math.max(0, this.hp - dmg);
    this.flashT = 0.12;
    this.cam?.shake(0.12, 0.12);
    if (this.hp === 0) { this.alive = false; this.fsm.set('dead'); emit(EVENTS.PLAYER_DIED); return dmg; }
    const armored = this.fsm.is('skill') && (this.skill?.id === 'blackHurricane' || this.skill?.id === 'blackMeteorite');
    if (!armored) {
      this.ctrl.setHorizontal(h.nx * (h.knock || 3), h.nz * (h.knock || 3));
      this.fsm.set('hurt');
    }
    if (h.root) this.rootedT = h.root;
    if (h.slow) this.slowT = h.slow; // Heath's frost field
    return dmg;
  }

  heal(n) { this.hp = Math.min(this.d.maxHp, this.hp + n); }

  /** Render-time interpolation + animator drive. */
  render(alpha, frameDt) {
    const p = this.ctrl.pos, r = this.h.root;
    r.position.set(this.prev.x + (p.x - this.prev.x) * alpha, this.prev.y + (p.y - this.prev.y) * alpha, this.prev.z + (p.z - this.prev.z) * alpha);
    r.rotation.y = lerpAngle(this.prevYaw, this.yaw, alpha);
    const a = this.anim, st = this.fsm.name;
    a.speed = st === 'idle' || st === 'move' || st === 'jump' ? this.ctrl.horizontalSpeed() : 0;
    a.grounded = this.ctrl.grounded || st === 'skill';
    a.roll = st === 'dodge' ? Math.min(1, this.fsm.time / this.d.dodge.duration) : -1;
    a.dead = st === 'dead' ? Math.min(1, this.fsm.time / 0.5) : 0;
    if (st === 'hurt') { a.action = 'hurt'; a.actionU = Math.min(1, this.fsm.time / this.d.hurt.duration); }
    this.animator.update(frameDt, a);
    this.h.flash(this.flashT > 0 ? 0.8 : 0);
    if (this.gauge.blackAsta !== this.wasDark) { this.wasDark = this.gauge.blackAsta; this.h.setDark(this.wasDark); }
  }
}

// ---- locomotion states (this = Player) ----
const LOCO_STATES = {
  idle: {
    update(dt) {
      this.locomotion(dt);
      if (!this.ctrl.grounded && !this.ctrl.canJump()) return 'jump';
      const a = this.groundActions(); if (a) return a;
      if (this.ctrl.horizontalSpeed() > 0.2) return 'move';
    },
  },
  move: {
    update(dt) {
      this.locomotion(dt);
      if (!this.ctrl.grounded && !this.ctrl.canJump()) return 'jump';
      const a = this.groundActions(); if (a) return a;
      if (this.ctrl.horizontalSpeed() <= 0.2 && this.wish.mag < 0.1) return 'idle';
    },
    exit() { this.sprinting = false; },
  },
  jump: {
    update(dt) {
      this.sprinting = false;
      this.ctrl.steer(dt, this.wish.x, this.wish.z, Math.max(this.d.move.walkSpeed, this.ctrl.horizontalSpeed()));
      this.faceToward(this.wish.x, this.wish.z, dt);
      if (this.consume('jump') && this.ctrl.canJump()) { this.ctrl.jump(); emit(EVENTS.PLAYER_JUMP); }
      if (this.buffer.name === 'antiMagicSlash') { this.consume('antiMagicSlash'); return 'slash'; }
      if (this.ctrl.grounded) return this.wish.mag > 0.1 ? 'move' : 'idle';
    },
  },
  dodge: {
    enter() {
      const w = this.wish;
      if (w.mag > 0.1) { const l = Math.hypot(w.x, w.z); this.dodgeDir.x = w.x / l; this.dodgeDir.z = w.z / l; } else {
        this.dodgeDir.x = Math.sin(this.yaw); this.dodgeDir.z = Math.cos(this.yaw);
      }
      this.yaw = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
      this.fx?.dust(this.pos.x, this.pos.z, 5, 0.8); this.fx?.spell.rush(this.pos, this.yaw, 0.28, 0xcfeaf2); this.cam?.kick?.(5, 0.3);
      emit(EVENTS.PLAYER_DODGE);
    },
    update(dt) {
      const d = this.d.dodge, t = this.fsm.time;
      this.invulnerable = t >= d.iframeStart && t <= d.iframeEnd;
      if (t < d.duration) {
        const vmax = d.distance / (0.7 * d.duration); // v(u) = vmax(1 - 0.6u) integrates to `distance`
        const v = vmax * (1 - 0.6 * (t / d.duration)) * this.blackScale().move;
        this.ctrl.setHorizontal(this.dodgeDir.x * v, this.dodgeDir.z * v);
        return undefined;
      }
      this.ctrl.steer(dt, this.wish.x * 0.5, this.wish.z * 0.5, this.d.move.walkSpeed);
      if (t >= d.duration + d.recovery) return this.ctrl.grounded ? 'idle' : 'jump';
      if (this.buffer.name !== 'dodge') { const n = this.cancelInto(); if (n) return n; }
    },
    exit() { this.invulnerable = false; },
  },
  hurt: {
    update(dt) {
      this.ctrl.steer(dt, 0, 0, 0);
      if (this.fsm.time >= this.d.hurt.duration) return 'idle';
    },
    exit() { if (this.anim) this.anim.action = null; },
  },
  dead: { update(dt) { this.ctrl.steer(dt, 0, 0, 0); } },
};
