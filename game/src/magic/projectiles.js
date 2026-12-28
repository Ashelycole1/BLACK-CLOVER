// Pooled projectiles: enemy spells (cuttable by Anti Magic) and Asta's Black Slash wave.
// API: fire({...}) | cutInArc(origin, yaw, range, arc) -> count | cutInSphere(c, r) | update(dt)
import * as THREE from 'three';
import { fxMaterial } from '../fx/glsl.js';
import { emit } from '../core/events.js';
import { COMBAT_EVENTS, newAttackId } from '../combat/combat.js';

const POOL = 40;

/** Spell body and tail share one shader family. kind: 0 arcane, 1 fire, 2 water, 3 ice, 4 metal. */
const KIND = { fire: 1, water: 2, ice: 3, chain: 4, earth: 4 };
const ORB = `uniform float uKind; varying vec3 vN, vV;
  void main() { float f = max(dot(normalize(vN), normalize(vV)), 0.0), rim = pow(1.0 - f, 2.0); vec2 q = vP.xy * 2.4 + vP.zx; vec3 c = uHot; float a = 1.0, n;
    if (uKind < 0.5) { n = fbm(q * 1.4 + vec2(uTime * 2.6, -uTime * 1.7)); c = mix(uInk, uHot * 1.3, smoothstep(0.35, 0.62, n)); c = mix(c, vec3(1.0), smoothstep(0.66, 0.8, n)); c += uHot * rim * 1.4; }
    else if (uKind < 1.5) { n = fbm(q + vec2(0.0, -uTime * 4.0)); c = mix(vec3(0.75, 0.08, 0.02), vec3(1.0, 0.55, 0.1), smoothstep(0.3, 0.55, n)); c = mix(c, vec3(1.0, 0.95, 0.7), smoothstep(0.55, 0.72, n + f * 0.15)); a = smoothstep(0.12, 0.42, f + n * 0.35); }
    else if (uKind < 2.5) { n = fbm(q * 0.9 + uTime * 1.5); c = uHot * (0.35 + 0.35 * n) + vec3(0.9, 1.0, 1.0) * (smoothstep(0.6, 0.72, n) * 0.8 + rim * 0.9); a = 0.62 + rim * 0.38; }
    else if (uKind < 3.5) { n = abs(sin(q.x * 3.0 + sin(q.y * 4.0))); c = mix(vec3(0.32, 0.62, 0.86), vec3(0.95, 1.0, 1.0), smoothstep(0.75, 0.98, n) + rim * 0.7); a = 0.88; }
    else { n = 0.5 + 0.5 * sin(vP.y * 16.0 + vP.x * 9.0); c = mix(vec3(0.16, 0.18, 0.22), vec3(0.85, 0.9, 0.95), n * n * f + rim * 0.5); }
    gl_FragColor = vec4(c * a, a); #include <colorspace_fragment>
  }`.replace('#include', '\n#include');
const TAIL = `uniform float uKind; void main() { float y = vUv.y, n = fbm(vec2(vUv.x * 9.0 + uSeed, y * 3.0 + uTime * 7.0)), a = smoothstep(1.0 - y, 1.0 - y + 0.4, n + y * 0.5) * y; gl_FragColor = vec4(uHot * a * 0.9 + vec3(1.0) * pow(a, 5.0) * 0.6, a * 0.25); }`;
const ORB_VS = 'varying vec3 vN, vV, vP; varying vec2 vUv; void main() { vUv = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
/** Flying blade wave: ink crescent with a burning leading edge. */
const WAVE = `void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.x, -p.y), t = max(0.0, 1.0 - abs(a) / 1.45), n = fbm(vec2(a * 3.0, r * 7.0 + uTime * 6.0)); float inner = 0.93 - 0.42 * pow(t, 0.7), band = smoothstep(inner, inner + 0.12, r + (n - 0.5) * 0.12) * smoothstep(0.98, 0.94, r) * step(abs(a), 1.45), edge = smoothstep(0.82, 0.94, r) * band;
  gl_FragColor = vec4(uInk * band * 0.85 + uHot * (edge * 1.5 + smoothstep(0.6, 0.8, n) * band * 0.5) + vec3(1.0) * pow(edge, 5.0), band * 0.85); }`;

export class Projectiles {
  constructor(scene, world, combat, vfx) {
    this.world = world; this.combat = combat; this.vfx = vfx;
    this.list = [];
    const orb = new THREE.SphereGeometry(1, 16, 12), shard = new THREE.OctahedronGeometry(1.05, 0).scale(0.75, 0.75, 1.7), tail = new THREE.CylinderGeometry(0.9, 0.05, 4.2, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, -2.1);
    this.shapes = { orb, shard };
    const wave = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (let i = 0; i < POOL; i++) {
      const isWave = i >= POOL - 6; // last few slots are Black Slash waves
      const mesh = new THREE.Mesh(isWave ? wave : orb, isWave ? fxMaterial(WAVE) : fxMaterial(ORB, { uKind: 0 }, { vs: ORB_VS, side: THREE.FrontSide }));
      if (isWave) { const up = new THREE.Mesh(wave, mesh.material); up.rotation.z = Math.PI / 2; up.scale.setScalar(0.92); mesh.add(up); } else { const t = new THREE.Mesh(tail, fxMaterial(TAIL, { uKind: 0 })); mesh.add(t); mesh.userData.tail = t; }
      mesh.renderOrder = 5;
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
    const u = p.mesh.material.uniforms;
    if (p.wave) u.uHot.value.setHex(p.color < 0x333333 ? 0xe6ff9a : p.color);
    else { const kind = KIND[p.attr] ?? 0, tu = p.mesh.userData.tail.material.uniforms; p.mesh.geometry = kind === 3 ? this.shapes.shard : this.shapes.orb; u.uKind.value = kind; u.uHot.value.setHex(p.color); tu.uHot.value.setHex(p.color); tu.uSeed.value = Math.random() * 30; }
    p.mesh.scale.setScalar(p.wave ? (o.radius ?? 1) : p.r);
    p.mesh.rotation.set(0, Math.atan2(o.vx, o.vz), 0);
    p.mesh.position.set(p.x, p.y, p.z);
    return p;
  }

  kill(p, burst = true) {
    if (burst) { this.vfx.burst(p.x, p.y, p.z, 10, p.color, 3, 0.35, 0.22, 4, 0.5); this.vfx.fx?.spell.flare(p.x, p.y, p.z, 1.6 + p.r * 2, p.color); this.vfx.fx?.spell.wave(p.x, p.z, 1.3 + p.r, p.color, 0.35); }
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
      if (!p.wave) p.mesh.rotation.z += dt * 5;
      if ((p.trailT -= dt) <= 0) { p.trailT = 0.04; this.vfx.burst(p.x, p.y, p.z, 1, p.wave ? 0xe8ffe8 : p.color, 0.6, 0.3, p.wave ? 0.5 : 0.3, 0, 0); }
    }
  }
}

function hitsWorld(world, p) {
  for (const b of world.boxes) {
    if (p.y > b.maxY || p.y < b.minY) continue;
    if (p.x > b.minX - p.r && p.x < b.maxX + p.r && p.z > b.minZ - p.r && p.z < b.maxZ + p.r) return true;
  }
  return Math.abs(p.x - world.cx) > world.halfSize || Math.abs(p.z - world.cz) > world.halfSize;
}
