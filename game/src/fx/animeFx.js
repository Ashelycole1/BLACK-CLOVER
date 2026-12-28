// Effect layer: shader arcs, flares, shockwaves and ground cracks (spellFx.js), magic circles, chain whips, dust puffs, plus screen-space speed lines and impact flashes. All pooled; textures painted on canvases.
import * as THREE from 'three';
import { SpellFx } from './spellFx.js';
import { fxTime } from './glsl.js';

const cache = new Map();
function tex(key, size, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t); return t;
}

const circleTex = (color) => tex('circle' + color, 512, (g, s) => {
  g.translate(s / 2, s / 2); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 6;
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  ring(s * 0.47, 7); ring(s * 0.42, 3); ring(s * 0.27, 4); ring(s * 0.2, 2);
  g.font = `bold ${s * 0.045}px Georgia, serif`; g.textAlign = 'center';
  const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * Math.PI * 2); g.fillText(runes[i], 0, -s * 0.435); g.restore(); }
  g.lineWidth = 3; g.beginPath(); // hexagram between the rings
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 3; i++) {
    const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2;
    const x = Math.cos(a) * s * 0.27, y = Math.sin(a) * s * 0.27; if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.ellipse(0, -s * 0.09, s * 0.05, s * 0.08, 0, 0, Math.PI * 2); g.fill(); g.restore(); } // clover leaves
});
const puffTex = () => tex('puff', 64, (g, s) => {
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, s, s);
});
const quad = new THREE.PlaneGeometry(1, 1);

export class AnimeFx {
  constructor(scene, floor = () => 0) {
    this.scene = scene; this.floor = floor; this.spell = new SpellFx(scene, floor); this.hot = 0xe6ff9a; // current blade light
    const make = (n, factory) => Array.from({ length: n }, () => { const o = factory(); o.visible = false; o.userData = { t: 0, life: 1 }; scene.add(o); return o; });
    this.puffs = make(24, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), depthWrite: false, transparent: true })));
    this.circles = make(10, () => new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: circleTex('#b36bff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    this.circleMaps = new Map(); // colour -> texture (same shader, only the texture uniform changes)
    // chain whip: instanced links
    const link = new THREE.TorusGeometry(0.11, 0.035, 4, 8);
    this.chain = new THREE.InstancedMesh(link, new THREE.MeshStandardMaterial({ color: 0xaab3bd, roughness: 0.35, metalness: 0.6 }), 40);
    this.chain.count = 0; this.chain.frustumCulled = false; scene.add(this.chain);
    this.chainState = null;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    // screen overlays (DOM): flash + speed lines
    this.flashEl = document.createElement('div'); this.flashEl.className = 'fx-flash'; document.body.appendChild(this.flashEl);
    this.linesEl = document.createElement('canvas'); this.linesEl.className = 'fx-lines'; this.linesEl.width = this.linesEl.height = 512;
    document.body.appendChild(this.linesEl); this.drawLines();
    this.linesT = 0; this.flashT = 0; this.lastFlash = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  drawLines() {
    const g = this.linesEl.getContext('2d'), s = 512;
    g.translate(s / 2, s / 2);
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2, r0 = s * (0.22 + Math.random() * 0.12), w = 1 + Math.random() * 3;
      g.strokeStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`; g.lineWidth = w;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * s, Math.sin(a) * s); g.stroke();
    }
  }

  take(pool) { return pool.find((o) => !o.visible) || pool[0]; }

  /** Cutting arc. vertical = overhead; flip = sweep the other way. */
  slash(x, y, z, yaw, radius, vertical = false, anti = true, flip = false) { this.spell.arc(x, y, z, yaw, radius, { vertical, flip, hot: anti ? this.hot : 0xfff0c4, ink: anti ? 0x0b0a18 : 0x3a2413, tilt: vertical ? 0 : (flip ? -0.16 : 0.16) }); }

  spark(x, y, z, color = 0xffffff, size = 1.2, heavy = size >= 1.8) { this.spell.flare(x, y, z, size * 1.7, color, heavy); }

  /** Heavy landing: cracked ground, flying stone, double shockwave, dust. */
  slam(x, z, r, hot = this.hot) { this.spell.crack(x, z, r * 0.95, hot); this.spell.wave(x, z, r * 1.5, hot, 0.6); this.spell.wave(x, z, r * 0.8, 0xffffff, 0.32); this.spell.debris(x, z, 26, 6.5); this.dust(x, z, 14, 2); this.spell.flare(x, this.floor(x, z) + 0.7, z, r * 1.5, hot, true); }

  dust(x, z, count = 5, size = 0.9) {
    for (let i = 0; i < count; i++) {
      const p = this.take(this.puffs);
      const a = Math.random() * Math.PI * 2;
      p.position.set(x + Math.cos(a) * 0.3, this.floor(x, z) + 0.2, z + Math.sin(a) * 0.3); p.material.color.setHex(0xc9b48f); p.material.opacity = 0.7;
      p.userData = { t: 0, life: 0.55 + Math.random() * 0.2, size, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4 }; p.visible = true;
    }
  }

  /** Grimoire magic circle; ground = flat under (x,z), else facing yaw at height y. */
  magicCircle(x, y, z, radius, color = '#b36bff', duration = 0.8, ground = true, yaw = 0) {
    const c = this.take(this.circles);
    c.material.map = circleTex(color); // texture swap only (map stays non-null), no recompile
    c.position.set(x, ground ? this.floor(x, z) + 0.06 : y, z);
    c.rotation.set(ground ? -Math.PI / 2 : 0, ground ? 0 : yaw, 0, 'YXZ');
    c.userData = { t: 0, life: duration, r: radius * 2, ground }; c.visible = true;
    return c;
  }

  /** Revchi's lash: a real chain shooting out along yaw, then retracting. */
  chainWhip(x, z, yaw, length, duration = 0.5) { this.chainState = { x, z, yaw, length, t: 0, duration }; }

  flash(strength = 0.3) {
    const now = performance.now();
    if (this.reduced || now - this.lastFlash < 350) return; // photosensitivity: <= ~3 flashes per second
    this.lastFlash = now; this.flashT = 0.12; this.flashEl.style.opacity = String(strength);
  }

  speedLines(seconds = 0.4) { if (!this.reduced) this.linesT = Math.max(this.linesT, seconds); }

  update(dt) {
    fxTime.value += dt; this.spell.update(dt);
    for (const p of this.puffs) {
      if (!p.visible) continue;
      const u = (p.userData.t += dt) / p.userData.life;
      if (u >= 1) { p.visible = false; continue; }
      p.position.x += p.userData.vx * dt; p.position.z += p.userData.vz * dt; p.position.y += dt * 0.6;
      p.scale.setScalar(p.userData.size * (0.5 + u)); p.material.opacity = 0.7 * (1 - u);
    }
    for (const c of this.circles) {
      if (!c.visible) continue;
      const u = (c.userData.t += dt) / c.userData.life;
      if (u >= 1) { c.visible = false; continue; }
      const grow = Math.min(1, u * 5);
      c.scale.setScalar(c.userData.r * (0.6 + 0.4 * grow));
      c.rotateZ(dt * (c.userData.ground ? 0.8 : 2));
      c.material.opacity = u < 0.8 ? 0.95 : (1 - u) * 5;
    }
    const cs = this.chainState;
    if (cs) {
      cs.t += dt;
      const u = cs.t / cs.duration, reach = (u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6) * cs.length;
      if (u >= 1) { this.chain.count = 0; this.chainState = null; } else {
        const n = Math.min(40, Math.floor(reach / 0.18)), fx = Math.sin(cs.yaw), fz = Math.cos(cs.yaw);
        for (let i = 0; i < n; i++) {
          const d = i * 0.18 + 0.6, wave = Math.sin(i * 0.5 - cs.t * 20) * 0.08;
          this._e.set(i % 2 ? Math.PI / 2 : 0, cs.yaw, Math.PI / 2, 'YXZ'); this._q.setFromEuler(this._e);
          this._p.set(cs.x + fx * d + fz * wave, 1.1 + wave, cs.z + fz * d - fx * wave);
          this.chain.setMatrixAt(i, this._m.compose(this._p, this._q, this._s));
        }
        this.chain.count = n; this.chain.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flashEl.style.opacity = '0'; }
    if (this.linesT > 0) {
      this.linesT -= dt;
      this.linesEl.style.opacity = String(Math.min(0.75, this.linesT * 3));
      this.linesEl.style.transform = `translate(-50%, -50%) rotate(${Math.random() * 6}deg) scale(${1.1 + Math.random() * 0.05})`;
      if (this.linesT <= 0) this.linesEl.style.opacity = '0';
    }
  }
}
