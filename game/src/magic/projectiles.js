// Pooled projectiles: enemy spells (cuttable by Anti Magic) and Asta's Black Slash wave.
// API: fire({...}) | cutInArc(origin, yaw, range, arc) -> count | cutInSphere(c, r) | update(dt)
import * as THREE from 'three';
import { emit } from '../core/events.js';
import { COMBAT_EVENTS, newAttackId } from '../combat/combat.js';

const POOL = 40;

export class Projectiles {
  constructor(scene, world, combat, vfx) {
    this.world = world; this.combat = combat; this.vfx = vfx;
    this.list = [];
    const orb = new THREE.IcosahedronGeometry(1, 1);
    const wave = new THREE.TorusGeometry(1, 0.18, 4, 16, Math.PI * 0.9).rotateX(Math.PI / 2); // crescent bulging toward +Z (travel direction)
    for (let i = 0; i < POOL; i++) {
      const isWave = i >= POOL - 6; // last few slots are Black Slash waves
      const mesh = new THREE.Mesh(isWave ? wave : orb, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      mesh.visible = false;
      scene.add(mesh);
      this.list.push({ mesh, wave: isWave, active: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, r: 0.3, life: 0, team: 'enemy',
        damage: 0, knock: 0, spell: true, pierce: false, attackId: 0, color: 0xffffff, trailT: 0, attr: null,
        hit: { attackId: 0, team: 'enemy', damage: 0, knock: 0, attr: null, antiMagic: false, spell: true } });
    }
  }

  fire(o) {
    const p = this.list.find((q) => !q.active && q.wave === !!o.wave);
    if (!p) return null;
    Object.assign(p, { active: true, x: o.x, y: o.y ?? 1.2, z: o.z, vx: o.vx, vz: o.vz, r: o.radius ?? 0.3, life: o.life ?? 3,
      team: o.team, damage: o.damage, knock: o.knock ?? 3, spell: o.spell ?? true, pierce: !!o.pierce,
      attackId: newAttackId(), color: o.color ?? 0xb36bff, attr: o.attr ?? null, trailT: 0 });
    p.mesh.visible = true;
    p.mesh.material.color.setHex(p.color);
    p.mesh.scale.setScalar(p.wave ? (o.radius ?? 1) : p.r);
    p.mesh.rotation.set(0, Math.atan2(o.vx, o.vz), 0);
    p.mesh.position.set(p.x, p.y, p.z);
    return p;
  }

  kill(p, burst = true) {
    if (burst) this.vfx.burst(p.x, p.y, p.z, 10, p.color, 3, 0.35, 0.22, 4, 0.5);
    p.active = false; p.mesh.visible = false;
  }

  /** Anti Magic: destroy enemy spells inside an arc. Returns how many were cut. */
  cutInArc(origin, yaw, range, arc) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), half = arc / 2;
    let n = 0;
    for (const p of this.list) {
      if (!p.active || !p.spell || p.team === 'player') continue;
      const dx = p.x - origin.x, dz = p.z - origin.z, d = Math.hypot(dx, dz);
      if (d > range + p.r) continue;
      if (d > 0.3 && Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) > half) continue;
      this.cut(p); n++;
    }
    return n;
  }

  cutInSphere(c, radius) {
    let n = 0;
    for (const p of this.list) {
      if (!p.active || !p.spell || p.team === 'player') continue;
      if (Math.hypot(p.x - c.x, p.z - c.z) <= radius + p.r) { this.cut(p); n++; }
    }
    return n;
  }

  cut(p) {
    this.vfx.burst(p.x, p.y, p.z, 16, 0xe8ffe8, 5, 0.4, 0.25, 3, 0.5);
    this.vfx.burst(p.x, p.y, p.z, 8, 0x222222, 3, 0.5, 0.35, 2, 0.3);
    emit(COMBAT_EVENTS.SPELL_CUT, p);
    this.kill(p, false);
  }

  update(dt) {
    for (const p of this.list) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (p.life <= 0) { this.kill(p, !p.wave); continue; }
      // walls stop spells (waves pass over low props)
      if (!p.wave && hitsWorld(this.world, p)) { this.kill(p); continue; }
      const hit = p.hit; // reused: no per-tick allocation
      hit.attackId = p.attackId; hit.team = p.team; hit.damage = p.damage; hit.knock = p.knock;
      hit.attr = p.attr; hit.antiMagic = p.team === 'player';
      const n = this.combat.sphere(p, p.r, hit);
      if (n > 0 && !p.pierce) { this.kill(p); continue; }
      p.mesh.position.set(p.x, p.y, p.z);
      if (!p.wave) p.mesh.rotation.y += dt * 6;
      if ((p.trailT -= dt) <= 0) { p.trailT = 0.04; this.vfx.burst(p.x, p.y, p.z, 1, p.wave ? 0xe8ffe8 : p.color, 0.6, 0.3, p.wave ? 0.5 : 0.3, 0, 0); }
    }
  }
}

function hitsWorld(world, p) {
  for (const b of world.boxes) {
    if (p.y > b.maxY || p.y < b.minY) continue;
    if (p.x > b.minX - p.r && p.x < b.maxX + p.r && p.z > b.minZ - p.r && p.z < b.maxZ + p.r) return true;
  }
  return Math.abs(p.x) > world.halfSize || Math.abs(p.z) > world.halfSize;
}
