// Chapter 1 boss: Revchi Salik (Chain Magic, ex-Purple Orca). Canon magic, our own move design:
//  - Chain Lash: line telegraph, then a long whip. Parry it with a timed Anti Magic slash.
//  - Chain Bind: circle at your feet; caught = rooted (slash to break free).
//  - Chain Shield: absorbs damage; Anti Magic shatters it and staggers him.
//  - Phase 2 (50%): chain pillars rise and fire bolts; he adds chain volleys.
import * as THREE from 'three';
import { loadProp } from '../characters/propModels.js';
import { Enemy, BASE } from './enemy.js';
import { newAttackId } from '../combat/combat.js';
import { emit, EVENTS } from '../core/events.js';
import { GAUGE } from '../data/skills/asta.js';

export const BOSS_EVENTS = Object.freeze({ PHASE: 'boss:phase', SHIELD: 'boss:shield', PARRY: 'boss:parry' });

export class Revchi extends Enemy {
  constructor(...args) {
    super(...args);
    this.phase = 1; this.pillars = []; this.shieldCd = 3; this.lastMove = '';
    this.removeAfter = 99;
    this.shieldMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1),
      new THREE.MeshBasicMaterial({ color: 0x9aa3ad, wireframe: true, transparent: true, opacity: 0.55 }));
    this.shieldMesh.visible = false;
    this.ctx.scene.add(this.shieldMesh);
  }

  states() { return { ...BASE, ...BOSS }; }
  damageTakenScale() { return this.phase === 2 && this.pillars.some((p) => p.alive) ? this.d.pillarArmor : 1; }
  superArmor() { return !this.fsm.is('chase'); } // armored while attacking; shield break or parry still staggers

  raiseShield() {
    this.shield = this.d.shield; this.shieldMesh.visible = true;
    emit(BOSS_EVENTS.SHIELD, true);
  }

  breakShield() {
    this.shield = 0; this.shieldMesh.visible = false;
    this.ctx.vfx.burst(this.pos.x, 1.2, this.pos.z, 30, 0xd8dee6, 7, 0.6, 0.3, 6, 1);
    this.ctx.vfx.ring(this.pos.x, this.pos.z, 3, 0xe8ffe8, 0.4, 1.0);
    emit(BOSS_EVENTS.SHIELD, false);
    this.forceStagger = 1.2; // big punish window
  }

  receiveHit(h) {
    const r = super.receiveHit(h);
    if (this.alive && this.forceStagger) this.fsm.set('stagger');
    if (this.alive && this.phase === 1 && this.hp <= this.maxHp * this.d.phase2At) this.enterPhase2();
    return r;
  }

  enterPhase2() {
    this.phase = 2;
    emit(BOSS_EVENTS.PHASE, 2);
    for (let i = 0; i < this.d.pillarCount; i++) {
      const a = (i / this.d.pillarCount) * Math.PI * 2 + 0.5;
      this.pillars.push(new ChainPillar(this, Math.sin(a) * 9, Math.cos(a) * 9 - 2, i * 1.1));
    }
    this.raiseShield();
  }

  die() {
    super.die();
    this.shieldMesh.visible = false;
    for (const p of this.pillars) p.destroy();
  }

  update(dt) {
    super.update(dt);
    if (this.shieldCd > 0) this.shieldCd -= dt;
    this.shieldMesh.position.set(this.pos.x, 1.0, this.pos.z);
    this.shieldMesh.rotation.y += dt * 1.5;
    for (const p of this.pillars) p.update(dt);
  }

  pickMove() {
    const d = this.distToPlayer();
    if (this.shield <= 0 && this.shieldCd <= 0) { this.shieldCd = 14; this.raiseShield(); }
    const opts = [];
    if (d < this.d.lash.length - 1) opts.push('lash', 'lash');
    opts.push('bind');
    if (this.phase === 2) opts.push('volley', 'volley');
    let m = opts[Math.floor(Math.random() * opts.length)];
    if (m === this.lastMove && opts.length > 1) m = opts[(opts.indexOf(m) + 1) % opts.length];
    this.lastMove = m;
    return m;
  }
}

/** Phase-2 hazard: a chain pillar that fires bolts. Hittable (team enemy), 30 HP. */
class ChainPillar {
  constructor(boss, x, z, delay) {
    this.boss = boss; this.ctx = boss.ctx;
    this.pos = { x, y: 0, z }; this.radius = 0.6; this.team = 'enemy'; this.alive = true; this.lastAttackId = 0;
    this.hp = 30; this.t = -delay;
    const ice = boss.d.style === 'ice';
    this.mesh = new THREE.Mesh(ice ? new THREE.ConeGeometry(0.7, 3.4, 5) : new THREE.CylinderGeometry(0.35, 0.5, 3, 6),
      ice ? new THREE.MeshLambertMaterial({ color: 0xbfe6ff, emissive: 0x3a7fae, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }) : new THREE.MeshLambertMaterial({ color: 0x8c96a6, emissive: 0x222833 }));
    this.mesh.position.set(x, 1.5, z);
    this.ctx.scene.add(this.mesh);
    if (!ice) loadProp('chain_pillar').then((m) => { // Forma-built chained stone pillar replaces the placeholder cylinder
      if (!m || !this.alive) return;
      this.model = m; m.position.set(x, 0, z); this.ctx.scene.add(m); this.mesh.visible = false;
    });
    this.ctx.combat.add(this);
    this.ctx.vfx.ring(x, z, 2, 0x9aa3ad, 0.5);
  }

  receiveHit(h) {
    if (!this.alive) return false;
    this.hp -= h.damage;
    this.ctx.vfx.burst(this.pos.x, 1.5, this.pos.z, 8, 0xd8dee6, 4, 0.3, 0.2, 6, 1);
    if (this.hp <= 0) this.destroy();
    return h.damage;
  }

  destroy() {
    if (!this.alive) return;
    this.alive = false;
    this.ctx.vfx.burst(this.pos.x, 1.5, this.pos.z, 24, 0xd8dee6, 6, 0.5, 0.3, 8, 2);
    this.ctx.scene.remove(this.mesh);
    if (this.model) this.ctx.scene.remove(this.model);
    this.mesh.geometry.dispose(); this.mesh.material.dispose();
    this.ctx.combat.remove(this);
  }

  update(dt) {
    if (!this.alive || !this.boss.alive) return;
    this.t += dt;
    if (this.t >= this.boss.d.pillarInterval) {
      this.t = 0;
      const p = this.ctx.player.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz) || 1, v = this.boss.d.volley;
      this.ctx.projectiles.fire({ team: 'enemy', x: this.pos.x, y: 1.4, z: this.pos.z, vx: dx / d * v.speed, vz: dz / d * v.speed,
        radius: v.projRadius, life: v.life, damage: v.damage, color: v.color });
    }
  }
}

// ---- boss states (this = Revchi) ----
const BOSS = {
  chase: {
    update(dt) {
      const p = this.player.pos, dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      this.turnTo(Math.atan2(dx, dz), 6, dt);
      // keep mid range: close in from far, back off when crowded, strafe otherwise
      let mx = -dz / d * this.strafeDir * 0.7, mz = dx / d * this.strafeDir * 0.7;
      if (d > 7) { mx += dx / d; mz += dz / d; } else if (d < 3) { mx -= dx / d; mz -= dz / d; }
      const l = Math.hypot(mx, mz) || 1;
      this.steer(mx / l, mz / l, this.d.speed, dt);
      if (Math.random() < 0.006) this.strafeDir *= -1;
      if (this.player.alive && this.cooldown <= 0 && this.fsm.time > 0.5) return this.pickMove();
    },
  },
  lash: {
    enter() {
      const L = this.d.lash;
      this.yaw = this.yawToPlayer();
      this.ctx.vfx.telegraphLine(this.pos.x, this.pos.z, this.yaw, L.length, L.width, L.telegraph, this);
      this.anim.action = 'enemySwing'; this.struck = false;
    },
    update(dt) {
      const L = this.d.lash, t = this.fsm.time;
      this.steer(0, 0, 0, dt);
      this.anim.actionU = Math.min(1, (t / (L.telegraph + 0.2)) * 0.75);
      if (!this.struck && t >= L.telegraph) {
        this.struck = true;
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
        if (this.d.style === 'ice') { // ice lance: crystals erupt along the line
          for (let i = 1; i <= 10; i++) { const d = (i / 10) * L.length; this.ctx.fx?.spark(this.pos.x + fx * d, 0.6, this.pos.z + fz * d, 0xbfe9ff, 1.6); }
          this.ctx.fx?.dust(this.pos.x + fx * L.length * 0.5, this.pos.z + fz * L.length * 0.5, 6, 1.2);
        } else this.ctx.fx?.chainWhip(this.pos.x, this.pos.z, this.yaw, L.length, 0.55);
        for (let i = 1; i <= 12; i++) this.ctx.vfx.burst(this.pos.x + fx * i * L.length / 12, 1.0, this.pos.z + fz * i * L.length / 12, 2, 0xb8c2cc, 1.5, 0.3, 0.25, 2, 0.3);
        const pl = this.player, px = pl.pos.x - this.pos.x, pz = pl.pos.z - this.pos.z;
        const along = px * fx + pz * fz, side = Math.abs(px * fz - pz * fx);
        if (along > 0 && along < L.length && side < L.width / 2 + pl.radius) {
          // parry: a timed Anti Magic slash facing the chain shatters it
          if (pl.fsm.is('slash') && pl.fsm.time <= 0.25) {
            pl.gauge.gain(GAUGE.onCut);
            this.ctx.vfx.burst(pl.pos.x, 1.1, pl.pos.z, 26, 0xe8ffe8, 6, 0.45, 0.3, 4, 1);
            emit(BOSS_EVENTS.PARRY);
            this.forceStagger = 1.0; return 'stagger';
          }
          this.attackId = newAttackId();
          this.ctx.combat.sphere(pl.pos, 0.1, { attackId: this.attackId, team: 'enemy', damage: L.damage, knock: L.knock });
        }
        emit(EVENTS.ENEMY_ATTACK, this, 'lash');
      }
      if (t >= L.telegraph + L.recover) { this.cooldown = 0.6; return 'chase'; }
    },
    exit() { this.anim.action = null; },
  },
  bind: {
    enter() {
      const B = this.d.bind, p = this.player.pos;
      this.bx = p.x; this.bz = p.z; this.struck = false;
      this.ctx.vfx.telegraph(this.bx, this.bz, B.radius, B.telegraph, this);
      this.ctx.fx?.magicCircle(this.bx, 0, this.bz, B.radius, this.d.style === 'ice' ? '#bfe9ff' : '#9fc0d8', B.telegraph + 0.4);
      this.anim.action = 'cast';
    },
    update(dt) {
      const B = this.d.bind, t = this.fsm.time;
      this.steer(0, 0, 0, dt);
      this.turnTo(this.yawToPlayer(), 6, dt);
      this.anim.actionU = Math.min(0.75, (t / B.telegraph) * 0.6);
      if (!this.struck && t >= B.telegraph) {
        this.struck = true;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.ctx.vfx.burst(this.bx + Math.sin(a) * B.radius, 0.3, this.bz + Math.cos(a) * B.radius, 3, 0xb8c2cc, 2, 0.5, 0.3, -2, 3);
        }
        const p = this.player.pos;
        if (Math.hypot(p.x - this.bx, p.z - this.bz) <= B.radius) {
          this.attackId = newAttackId();
          this.ctx.combat.sphere(p, 0.1, { attackId: this.attackId, team: 'enemy', damage: B.damage, knock: 0.01, root: B.root, slow: B.slow });
        }
        emit(EVENTS.ENEMY_ATTACK, this, 'bind');
      }
      if (t >= B.telegraph + B.recover) { this.cooldown = 0.5; return 'chase'; }
    },
    exit() { this.anim.action = null; },
  },
  volley: {
    enter() {
      this.anim.action = 'cast'; this.fired = false;
      const h = this.pointAhead(0.8); this.ctx.fx?.magicCircle(h.x, 1.3, h.z, 0.8, '#9fc0d8', this.d.volley.telegraph + 0.3, false, this.yaw);
    },
    update(dt) {
      const V = this.d.volley, t = this.fsm.time;
      this.steer(0, 0, 0, dt);
      this.turnTo(this.yawToPlayer(), 8, dt);
      this.anim.actionU = Math.min(1, t / (V.telegraph + 0.4));
      if (!this.fired && t >= V.telegraph) {
        this.fired = true;
        const base = this.yawToPlayer();
        for (let i = 0; i < V.count; i++) {
          const a = base + (i - (V.count - 1) / 2) * V.spread / (V.count - 1) * 2;
          this.ctx.projectiles.fire({ team: 'enemy', x: this.pos.x + Math.sin(a), y: 1.3, z: this.pos.z + Math.cos(a),
            vx: Math.sin(a) * V.speed, vz: Math.cos(a) * V.speed, radius: V.projRadius, life: V.life, damage: V.damage, color: V.color });
        }
        emit(EVENTS.ENEMY_ATTACK, this, 'volley');
      }
      if (t >= V.telegraph + 0.6) { this.cooldown = 0.8; return 'chase'; }
    },
    exit() { this.anim.action = null; },
  },
  stagger: {
    enter() { this.ctx.vfx.cancelTelegraphs(this); this.anim.action = null; this.staggerFor = this.forceStagger || this.d.stagger; this.forceStagger = 0; },
    update(dt) {
      this.vel.x *= 0.88; this.vel.z *= 0.88;
      if (this.fsm.time >= this.staggerFor) { this.cooldown = 0.4; return 'chase'; }
    },
    exit() { this.anim.action = null; },
  },
};
