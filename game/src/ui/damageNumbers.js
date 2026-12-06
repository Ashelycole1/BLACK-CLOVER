// Pooled floating damage numbers (DOM, transform-only updates). Toggle-able per UX doc.
import * as THREE from 'three';

const POOL = 24, LIFE = 0.8;
const _v = new THREE.Vector3();

export class DamageNumbers {
  constructor() {
    this.layer = document.createElement('div');
    this.layer.className = 'dmg-layer';
    document.body.appendChild(this.layer);
    this.items = [];
    for (let i = 0; i < POOL; i++) {
      const el = document.createElement('div'); el.className = 'dmg'; el.hidden = true;
      this.layer.appendChild(el);
      this.items.push({ el, t: 0, x: 0, y: 0, z: 0, dx: 0 });
    }
    this.cursor = 0;
    this.enabled = localStorage.getItem('clover.dmgNumbers') !== 'off';
  }

  spawn(x, y, z, amount, kind = 'normal') {
    if (!this.enabled) return;
    const it = this.items[this.cursor]; this.cursor = (this.cursor + 1) % POOL;
    it.t = LIFE; it.x = x; it.y = y; it.z = z; it.dx = (Math.random() - 0.5) * 0.6;
    it.el.textContent = String(amount);
    it.el.className = `dmg ${kind}`;
    it.el.hidden = false;
  }

  update(camera, dt) {
    for (const it of this.items) {
      if (it.t <= 0) continue;
      it.t -= dt;
      if (it.t <= 0) { it.el.hidden = true; continue; }
      const u = 1 - it.t / LIFE;
      _v.set(it.x + it.dx * u, it.y + u * 0.9, it.z).project(camera);
      if (_v.z > 1) { it.el.hidden = true; continue; }
      it.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth}px, ${(-_v.y * 0.5 + 0.5) * innerHeight}px) scale(${1.2 - u * 0.3})`;
      it.el.style.opacity = String(Math.min(1, it.t / (LIFE * 0.4)));
    }
  }
}
