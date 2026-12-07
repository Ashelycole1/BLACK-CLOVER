// Generic chapter flow driven by data (data/chapters.js):
// intro scene -> waves (heal between) -> boss scene -> boss -> outro -> results (stars saved per chapter).
import { on, emit, EVENTS } from '../core/events.js';
import { COMBAT_EVENTS } from '../combat/combat.js';

const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

export class Chapter {
  constructor(def, g) { this.def = def; this.g = g; this.time = 0; this.damageTaken = 0; this.over = false; }

  async run(skipIntro) {
    const D = this.def, { dialogue, hud, spawner, player, sfx } = this.g;
    on(COMBAT_EVENTS.HIT, (hit, target, dealt) => { if (target === player) this.damageTaken += dealt; });
    on(EVENTS.PLAYER_DIED, () => this.defeat());

    if (!skipIntro) await dialogue.play(D.scenes.intro);
    if (D.tips?.start) hud.showTip(D.tips.start, 6);
    for (let i = 0; i < D.waves.length; i++) {
      const w = D.waves[i];
      hud.showBanner(w.banner); sfx.wave();
      emit(EVENTS.WAVE, i, w.banner);
      if (w.tip && D.tips?.[w.tip]) setTimeout(() => hud.showTip(D.tips[w.tip]), 1500);
      await new Promise((r) => spawner.startWave(w.enemies, r));
      if (this.over) return;
      if (i < D.waves.length - 1) {
        player.heal(D.healBetween?.hp ?? 20);
        hud.showBanner(D.healBetween?.text ?? 'Wave clear! +20 HP', 2.5);
        await wait(2.5);
      }
    }
    if (this.over) return;
    await wait(1);
    player.heal(D.bossHeal?.hp ?? 60);
    hud.showBanner(D.bossHeal?.text ?? 'Catch your breath: +60 HP', 2.2);
    await dialogue.play(D.scenes.boss);
    const boss = spawner.spawnBoss(D.boss.type, D.boss.spawn);
    hud.setBoss(boss);
    emit(EVENTS.WAVE, -1, 'boss'); // boss music + intro cinematic
    hud.showBanner(`BOSS: ${boss.d.name}`, 2.5);
    await new Promise((r) => on(COMBAT_EVENTS.KILL, (t) => { if (t === boss) r(); }));
    if (this.over) return;
    hud.setBoss(null);
    this.over = true;
    sfx.victory();
    await wait(1.8);
    await dialogue.play(D.scenes.outro);
    this.victory();
  }

  update(dt) { if (!this.over) this.time += dt; }

  rating() {
    const [two, three] = this.def.starTimes;
    let stars = 1;
    if (this.time <= two) stars++;
    if (this.time <= three && this.damageTaken < 60) stars++;
    return Math.min(3, stars);
  }

  victory() {
    const stars = this.rating(), key = `clover.${this.def.id}.stars`;
    const best = Math.max(stars, +(localStorage.getItem(key) || 0));
    localStorage.setItem(key, String(best));
    this.g.results.show({ win: true, stars, time: this.time, damageTaken: this.damageTaken, best, title: this.def.title, next: this.def.next });
  }

  async defeat() {
    if (this.over) return;
    this.over = true;
    await wait(1.4);
    await this.g.dialogue.play(this.def.scenes.defeat);
    this.g.results.show({ win: false });
  }
}
