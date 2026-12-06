// Chapter 1 flow: intro scene -> 3 waves -> boss scene -> Revchi -> outro -> results.
import { CH1 } from '../data/waves/ch1.js';
import { CH1_SCENES, TIPS } from '../data/dialogue/ch1.js';
import { on, emit, EVENTS } from '../core/events.js';
import { COMBAT_EVENTS } from '../combat/combat.js';

const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

export class Chapter1 {
  constructor(g) { this.g = g; this.time = 0; this.damageTaken = 0; this.over = false; }

  async run(skipIntro) {
    const { dialogue, hud, spawner, player, sfx } = this.g;
    on(COMBAT_EVENTS.HIT, (hit, target, dealt) => { if (target === player) this.damageTaken += dealt; });
    on(EVENTS.PLAYER_DIED, () => this.defeat());

    if (!skipIntro) await dialogue.play(CH1_SCENES.intro);
    hud.showTip(TIPS.lock, 6);
    for (let i = 0; i < CH1.waves.length; i++) {
      const w = CH1.waves[i];
      hud.showBanner(w.banner); sfx.wave();
      emit(EVENTS.WAVE, i, w.banner);
      setTimeout(() => hud.showTip(TIPS[w.tip]), 1500);
      await new Promise((r) => spawner.startWave(w.enemies, r));
      if (this.over) return;
      if (i < CH1.waves.length - 1) {
        player.heal(20);
        hud.showBanner('Wave clear! Charmy left a snack: +20 HP', 2.5);
        await wait(2.5);
      }
    }
    if (this.over) return;
    await wait(1);
    player.heal(60); // fair start for the boss fight
    hud.showBanner('Sister Lily patched you up: +60 HP', 2.2);
    await dialogue.play(CH1_SCENES.boss);
    const boss = spawner.spawnBoss(CH1.boss.type, CH1.boss.spawn);
    hud.setBoss(boss);
    emit(EVENTS.WAVE, -1, 'boss'); // music switches to the boss theme
    hud.showBanner('BOSS: Revchi Salik', 2.5);
    await new Promise((r) => on(COMBAT_EVENTS.KILL, (t) => { if (t === boss) r(); }));
    if (this.over) return;
    hud.setBoss(null);
    this.over = true;
    sfx.victory();
    await wait(1.8);
    await dialogue.play(CH1_SCENES.outro);
    this.victory();
  }

  update(dt) { if (!this.over) this.time += dt; }

  rating() {
    const [two, three] = CH1.starTimes;
    let stars = 1;
    if (this.time <= two) stars++;
    if (this.time <= three && this.damageTaken < 60) stars++;
    return Math.min(3, stars);
  }

  victory() {
    const stars = this.rating();
    const best = Math.max(stars, +(localStorage.getItem('clover.ch1.stars') || 0));
    localStorage.setItem('clover.ch1.stars', String(best));
    this.g.results.show({ win: true, stars, time: this.time, damageTaken: this.damageTaken, best });
  }

  async defeat() {
    if (this.over) return;
    this.over = true;
    await wait(1.4);
    await this.g.dialogue.play(CH1_SCENES.defeat);
    this.g.results.show({ win: false });
  }
}
