// DOM HUD v1: HP, stamina, Anti Magic gauge, 4 skill slots (cooldown sweep + cost), boss bar, wave banner,
// tip bubble (Nero), lock-on reticle with enemy HP. Writes the DOM only when values change.
import * as THREE from 'three';
import { icon as moveIcon } from './icons.js';

const _v = new THREE.Vector3();

function div(cls, parent, text) {
  const d = document.createElement('div'); d.className = cls;
  if (text) d.textContent = text;
  parent?.appendChild(d); return d;
}

export class Hud {
  constructor(characterName, skills, keys) {
    this.root = div('hud-root', document.body);
    const top = div('hud', this.root);
    div('hud-name', top, characterName);
    this.hp = this.bar(top, 'hp', 'Health');
    this.st = this.bar(top, 'stamina', 'Stamina');
    this.gauge = this.bar(top, 'gauge', 'Anti Magic gauge');
    this.prompt = div('hud-prompt', top, 'V: BLACK ASTA!');
    this.prompt.hidden = true;

    this.slots = div('hud-slots', this.root);
    this.slotEls = skills.map((k, i) => {
      const s = div('slot', this.slots);
      div('slot-key', s, keys[i]);
      const icon = div('slot-name', s);
      icon.innerHTML = moveIcon(k.anim); if (!icon.firstChild) icon.textContent = k.short;
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', k.name);
      div('slot-cost', s, String(k.cost));
      const sweep = div('slot-sweep', s);
      s.title = `${k.name} (${k.cost} gauge)`;
      return { el: s, sweep, last: -1, afford: null };
    });

    this.banner = div('hud-banner', this.root); this.banner.hidden = true;
    this.tip = div('hud-tip', this.root); this.tip.hidden = true;
    this.boss = div('hud-boss', this.root); this.boss.hidden = true;
    this.bossName = div('hud-boss-name', this.boss);
    this.bossBar = this.bar(this.boss, 'boss', 'Boss health');
    this.bossShield = div('hud-boss-shield', this.boss, 'CHAIN SHIELD'); this.bossShield.hidden = true;
    this.reticle = div('hud-reticle', this.root); this.reticle.hidden = true;
    this.reticleBar = div('hud-reticle-bar', this.reticle);
    this.reticleFill = div('', this.reticleBar);
    this.bannerT = 0; this.tipT = 0;
  }

  bar(parent, cls, label) {
    const b = div(`bar ${cls}`, parent); b.setAttribute('role', 'meter'); b.setAttribute('aria-label', label);
    const fill = document.createElement('span'); b.appendChild(fill);
    const txt = document.createElement('b'); b.appendChild(txt);
    return { b, fill, txt, last: -1 };
  }

  setBar(bar, ratio, text) {
    const v = Math.round(ratio * 1000);
    if (v === bar.last) return;
    bar.last = v;
    bar.fill.style.width = `${ratio * 100}%`;
    if (text !== undefined) bar.txt.textContent = text;
  }

  /** Arena score readout (top right). */
  showScore(score, wave) {
    if (!this.score) { this.score = div('hud-score', this.root); }
    this.score.textContent = `Wave ${wave}   ${score.toLocaleString()} pts`;
  }

  showBanner(text, seconds = 2.2) { this.banner.textContent = text; this.banner.hidden = false; this.bannerT = seconds; }
  showTip(text, seconds = 7) { this.tip.textContent = text; this.tip.hidden = false; this.tipT = seconds; }
  setBoss(enemy) { this.bossEnemy = enemy; this.boss.hidden = !enemy; if (enemy) this.bossName.textContent = enemy.d.name; }

  shake(el) { el.classList.remove('refused'); void el.offsetWidth; el.classList.add('refused'); }
  flashStamina() { this.shake(this.st.b); }
  refuseSlot(i) { this.shake(this.slotEls[i].el); }

  update(player, camera, dt) {
    this.setBar(this.hp, player.hp / player.d.maxHp, String(Math.ceil(player.hp)));
    this.setBar(this.st, player.stamina.ratio);
    this.st.b.classList.toggle('exhausted', player.stamina.exhausted);
    const g = player.gauge;
    this.setBar(this.gauge, g.ratio);
    this.gauge.b.classList.toggle('full', g.full && !g.blackAsta);
    this.gauge.b.classList.toggle('black', g.blackAsta);
    this.prompt.hidden = !(g.full && !g.blackAsta);

    for (let i = 0; i < player.skills.length; i++) {
      const k = player.skills[i], s = this.slotEls[i], cd = player.cooldowns[i] / k.cooldown;
      const v = Math.round(cd * 100);
      if (v !== s.last) { s.last = v; s.sweep.style.background = v > 0 ? `conic-gradient(rgba(0,0,0,0.65) ${v}%, transparent 0)` : 'none'; }
      const afford = g.canAfford(k.cost);
      if (afford !== s.afford) { s.afford = afford; s.el.classList.toggle('poor', !afford); }
    }

    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) this.banner.hidden = true;
    if (this.tipT > 0 && (this.tipT -= dt) <= 0) this.tip.hidden = true;

    const b = this.bossEnemy;
    if (b) { this.setBar(this.bossBar, b.hp / b.maxHp); this.bossShield.hidden = !(b.shield > 0); this.bossShield.textContent = b.d.shieldName || 'SHIELD'; }

    const t = player.lockTarget;
    if (t && t.alive) {
      _v.set(t.pos.x, 2.1, t.pos.z).project(camera);
      if (_v.z < 1) {
        this.reticle.hidden = false;
        this.reticle.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth}px, ${(-_v.y * 0.5 + 0.5) * innerHeight}px)`;
        this.reticleFill.style.width = `${(t.hp / t.maxHp) * 100}%`;
      } else this.reticle.hidden = true;
    } else this.reticle.hidden = true;
  }
}
