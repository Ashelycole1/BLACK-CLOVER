// Asta's Anti Magic gauge (no mana, canon). Gains from hits/cuts/perfect dodges, decays out of combat,
// drains during Black Asta. Pure (unit-tested).

export class AntiMagicGauge {
  constructor(cfg, blackCfg) {
    this.cfg = cfg; this.black = blackCfg;
    this.value = 0;
    this.sinceCombat = 99;
    this.blackTime = 0; // > 0 while Black Asta is active
    this.gainScale = 1; // difficulty multiplier
  }

  get ratio() { return this.value / this.cfg.max; }
  get full() { return this.value >= this.cfg.max; }
  get blackAsta() { return this.blackTime > 0; }

  gain(amount) {
    this.sinceCombat = 0;
    if (this.blackAsta) return;
    this.value = Math.min(this.cfg.max, this.value + amount * this.gainScale);
  }

  /** Skill cost after Black Asta's discount. */
  cost(base) { return this.blackAsta ? base * (this.black.costScale ?? 1) : base; }

  canAfford(cost) { return this.blackAsta ? this.blackTime > 0 : this.value >= cost; }

  spend(cost) {
    if (!this.canAfford(cost)) return false;
    if (this.blackAsta) this.blackTime = Math.max(0.01, this.blackTime - this.black.duration * (this.cost(cost) / this.cfg.max)); // spends transformation time
    else this.value -= cost;
    this.sinceCombat = 0;
    return true;
  }

  /** Start Black Asta if the gauge is full. */
  transform() {
    if (!this.full || this.blackAsta) return false;
    this.blackTime = this.black.duration;
    return true;
  }

  update(dt) {
    this.sinceCombat += dt;
    if (this.blackAsta) {
      this.blackTime = Math.max(0, this.blackTime - dt);
      this.value = this.cfg.max * (this.blackTime / this.black.duration);
      return;
    }
    if (this.sinceCombat > this.cfg.decayDelay) this.value = Math.max(0, this.value - this.cfg.decay * dt);
  }
}
