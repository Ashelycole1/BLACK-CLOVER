// Mana pool for mage characters (Yuno etc.). Asta never uses this (canon: zero mana).
// Backlash: casting with too little mana still fires at reduced power and hurts the caster.

export class Mana {
  constructor(cfg) {
    this.cfg = { max: 100, regen: 8, regenDelay: 1.5, combatScale: 0.5, backlashPower: 0.5, backlashHp: 0.1, ...cfg };
    this.value = this.cfg.max;
    this.sinceCast = 99;
    this.regenScale = 1;
  }

  get ratio() { return this.value / this.cfg.max; }

  /** Returns 1 (full power) or backlashPower if mana was short. */
  spend(cost) {
    this.sinceCast = 0;
    if (this.value >= cost) { this.value -= cost; return 1; }
    this.value = 0;
    return this.cfg.backlashPower;
  }

  update(dt, inCombat) {
    this.sinceCast += dt;
    if (this.sinceCast < this.cfg.regenDelay) return;
    const r = this.cfg.regen * (inCombat ? this.cfg.combatScale : 1) * this.regenScale;
    this.value = Math.min(this.cfg.max, this.value + r * dt);
  }
}
