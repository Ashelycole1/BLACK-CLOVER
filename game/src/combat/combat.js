// Combat core: damage formula, hit queries (arc / sphere), hit-stop, and feedback events.
// Entities that can be hit expose: pos {x,y,z}, radius, team ('player'|'enemy'), alive, receiveHit(hit).
import { emit } from '../core/events.js';

export const COMBAT_EVENTS = Object.freeze({
  HIT: 'combat:hit', // (hit, target)
  SPELL_CUT: 'combat:spellCut', // (projectile)
  KILL: 'combat:kill', // (target)
  PLAYER_HURT: 'combat:playerHurt', // (hit)
});

const ATTR = {
  // game rule (not canon): advantage 1.25, disadvantage 0.8. Anti Magic ignores the table.
  water: { fire: 1.25, lightning: 0.8 }, fire: { wind: 1.25, plant: 1.25, ice: 1.25, water: 0.8 },
  wind: { lightning: 1.25, fire: 0.8 }, lightning: { water: 1.25, wind: 0.8 }, ice: { water: 1.25, fire: 0.8 },
};
export function attributeMultiplier(attacker, defender) {
  if (attacker === 'antiMagic' || !attacker || !defender) return 1;
  return ATTR[attacker]?.[defender] ?? 1;
}

let nextAttackId = 1;
export const newAttackId = () => nextAttackId++;

export class Combat {
  constructor() {
    this.targets = []; // enemies (+ player) registered here
    this.hitstop = 0;
    this.rng = Math.random;
    this.enemyDamageScale = 1;
  }

  add(t) { this.targets.push(t); }
  remove(t) { const i = this.targets.indexOf(t); if (i >= 0) this.targets.splice(i, 1); }

  freeze(seconds) { this.hitstop = Math.max(this.hitstop, seconds); }

  /** Final damage = base * attribute * (1 + combo) * rand(0.95, 1.05). */
  damage(base, attr, targetAttr, comboBonus = 0) {
    return Math.max(1, Math.round(base * attributeMultiplier(attr, targetAttr) * (1 + comboBonus) * (0.95 + this.rng() * 0.1)));
  }

  /**
   * Hit every opposing target inside a horizontal arc in front of `origin` (facing yaw).
   * hit = { attackId, team, damage, attr, knock, heavy, antiMagic }. Returns number of targets hit.
   */
  arc(origin, yaw, range, arcAngle, hit) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), half = arcAngle / 2;
    let n = 0;
    for (const t of this.targets) {
      if (!t.alive || t.team === hit.team || t.lastAttackId === hit.attackId) continue;
      const dx = t.pos.x - origin.x, dz = t.pos.z - origin.z;
      const d = Math.hypot(dx, dz);
      if (d > range + t.radius || Math.abs(t.pos.y - origin.y) > 2.2) continue;
      if (d > 0.3) {
        const cos = (dx * fx + dz * fz) / d;
        if (Math.acos(Math.max(-1, Math.min(1, cos))) > half) continue;
      }
      this.apply(t, hit, dx / (d || 1), dz / (d || 1));
      n++;
    }
    return n;
  }

  /** Hit every opposing target within a sphere (horizontal radius). */
  sphere(center, radius, hit) {
    let n = 0;
    for (const t of this.targets) {
      if (!t.alive || t.team === hit.team || t.lastAttackId === hit.attackId) continue;
      const dx = t.pos.x - center.x, dz = t.pos.z - center.z;
      const d = Math.hypot(dx, dz);
      if (d > radius + t.radius || Math.abs(t.pos.y - center.y) > 2.4) continue;
      this.apply(t, hit, dx / (d || 1), dz / (d || 1));
      n++;
    }
    return n;
  }

  apply(t, hit, nx, nz) {
    t.lastAttackId = hit.attackId;
    const dealt = t.receiveHit({ ...hit, nx, nz });
    if (dealt === false) return;
    emit(COMBAT_EVENTS.HIT, hit, t, dealt);
    if (!t.alive) emit(COMBAT_EVENTS.KILL, t);
    this.freeze(!t.alive || hit.heavy ? 0.11 : 0.06); // COMBAT doc: 50-80 ms, 100-120 on heavy/kill
  }
}
