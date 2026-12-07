// Boss intro: a 3-second cinematic. The camera sweeps low around the boss (full body in frame) while an
// anime title card slashes in. Gameplay is frozen meanwhile; any attack/jump press skips it.
import { Vector3 } from 'three';

const DURATION = 3.2;
const _p = new Vector3(), _t = new Vector3();

export class BossIntro {
  constructor(camera, fx) {
    this.cam = camera; this.fx = fx; this.boss = null; this.t = 0; this.resolve = null;
    this.card = document.createElement('div');
    this.card.className = 'boss-card'; this.card.hidden = true;
    this.card.innerHTML = '<div class="boss-band"></div><p class="boss-name"></p><p class="boss-title"></p>';
    document.body.appendChild(this.card);
  }

  get active() { return !!this.boss; }

  play(boss, title) {
    this.boss = boss; this.t = 0;
    this.card.querySelector('.boss-name').textContent = boss.d.name;
    this.card.querySelector('.boss-title').textContent = title;
    this.card.hidden = false;
    this.card.classList.remove('is-in'); void this.card.offsetWidth; this.card.classList.add('is-in');
    this.fx?.speedLines(0.8);
    return new Promise((r) => { this.resolve = r; });
  }

  skip() { if (this.boss && this.t > 0.6) this.t = DURATION; }

  render(dt) {
    if (!this.boss) return;
    this.t += dt;
    const b = this.boss.pos, u = Math.min(1, this.t / DURATION);
    const ang = this.boss.yaw + 0.9 - u * 1.4, dist = 4.2 - u * 1.2; // low sweep from his left to front
    _p.set(b.x + Math.sin(ang) * dist, 0.7 + u * 0.5, b.z + Math.cos(ang) * dist);
    _t.set(b.x, 1.15, b.z);
    this.cam.position.lerp(_p, Math.min(1, dt * 6 + (this.t < dt * 2 ? 1 : 0)));
    this.cam.lookAt(_t);
    if (this.t >= DURATION) {
      this.card.classList.remove('is-in'); this.card.hidden = true;
      this.boss = null;
      const r = this.resolve; this.resolve = null; r?.();
    }
  }
}
