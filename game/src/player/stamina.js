// Stamina pool: sprint drain, dodge cost, delayed regen, exhaustion lock. Pure (unit-tested).

export class Stamina {
  constructor(cfg) {
    this.cfg = cfg;
    this.value = cfg.max;
    this.sinceUse = 0;
    this.exhausted = false;
  }

  get ratio() { return this.value / this.cfg.max; }

  /** Spend an instant cost (dodge). Returns false (and spends nothing) if not enough. */
  spend(amount) {
    if (this.value < amount) return false;
    this.value -= amount;
    this.sinceUse = 0;
    if (this.value <= 0) { this.value = 0; this.exhausted = true; }
    return true;
  }

  canSprint() { return !this.exhausted && this.value > 0; }

  /** Per tick: drain if sprinting, else regen after the delay. */
  update(dt, sprinting) {
    const c = this.cfg;
    if (sprinting && this.canSprint()) {
      this.value -= c.sprintDrain * dt;
      this.sinceUse = 0;
      if (this.value <= 0) { this.value = 0; this.exhausted = true; }
      return;
    }
    this.sinceUse += dt;
    if (this.sinceUse >= c.regenDelay) this.value = Math.min(c.max, this.value + c.regen * dt);
    if (this.exhausted && this.value >= c.exhaustedUntil) this.exhausted = false;
  }
}
