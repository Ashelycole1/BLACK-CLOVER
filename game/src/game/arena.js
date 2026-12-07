// Arena mode: endless escalating waves on the Hage square. Revchi returns as a mini-boss every 5th wave.
// Score per kill (+ wave-clear bonus); best score and wave saved in localStorage.
import { on, emit, EVENTS } from '../core/events.js';
import { COMBAT_EVENTS } from '../combat/combat.js';

const POINTS = { thug: 100, rogueMage: 150, revchi: 1500 };
const KEY = 'clover.arena.best';
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

export function waveFor(n) {
  if (n % 5 === 0) return [['revchi', 1], ['thug', Math.min(4, Math.floor(n / 5))]];
  return [['thug', Math.min(6, 2 + Math.floor(n * 0.8))], ['rogueMage', Math.min(4, Math.floor(n / 2))]];
}

export class ArenaMode {
  constructor(g) { this.g = g; this.score = 0; this.wave = 0; this.over = false; this.time = 0; }

  get best() { try { return JSON.parse(localStorage.getItem(KEY)) || { score: 0, wave: 0 }; } catch { return { score: 0, wave: 0 }; } }

  async run() {
    const { hud, spawner, player, sfx } = this.g;
    on(COMBAT_EVENTS.KILL, (t) => {
      if (this.over || t === player) return;
      this.score += POINTS[t.type] || 50;
      hud.showScore?.(this.score, this.wave);
    });
    on(EVENTS.PLAYER_DIED, () => this.end());
    hud.showTip('Arena: survive as many waves as you can. Every 5th wave, Revchi returns.', 6);
    while (!this.over) {
      this.wave++;
      const groups = waveFor(this.wave);
      const boss = groups.some(([t]) => t === 'revchi');
      hud.showBanner(boss ? `Wave ${this.wave}: Revchi returns!` : `Wave ${this.wave}`, 2);
      hud.showScore?.(this.score, this.wave);
      sfx.wave();
      emit(EVENTS.WAVE, boss ? -2 : this.wave, 'arena');
      await new Promise((r) => spawner.startWave(groups, r));
      if (this.over) return;
      this.score += 250 * this.wave;
      player.heal(15);
      hud.showBanner(`Wave ${this.wave} clear! +${250 * this.wave}`, 1.8);
      hud.showScore?.(this.score, this.wave);
      await wait(2.2);
    }
  }

  update(dt) { if (!this.over) this.time += dt; }

  async end() {
    if (this.over) return;
    this.over = true;
    const best = this.best, isBest = this.score > best.score;
    if (isBest) localStorage.setItem(KEY, JSON.stringify({ score: this.score, wave: this.wave }));
    await wait(1.4);
    this.g.results.showArena({ score: this.score, wave: this.wave, best: isBest ? { score: this.score, wave: this.wave } : best, isBest });
  }
}
