// Anime VFX layer: painted-texture slash arcs, star sparks, grimoire magic circles, chain whips, Black Asta
// flame aura, dust puffs, plus screen-space speed lines and impact flashes. All pooled; textures painted on canvases.
import * as THREE from 'three';

const cache = new Map();
function tex(key, size, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t); return t;
}

// crescent slash: thick in the middle, tapering to points, soft outer glow
const slashTex = (core) => tex('slash' + core, 256, (g, s) => {
  g.translate(s / 2, s / 2);
  for (const [w, a] of [[1, 0.25], [0.7, 0.6], [0.4, 1]]) {
    g.beginPath();
    g.arc(0, 0, s * 0.46, -1.25, 1.25);
    g.arc(s * 0.16 * w - s * 0.16, 0, s * 0.46 - s * 0.16 * w, 1.25, -1.25, true);
    g.closePath();
    g.fillStyle = core; g.globalAlpha = a; g.fill();
  }
  g.globalAlpha = 0.8; g.strokeStyle = core; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const a = -1 + i * 0.4; g.beginPath(); g.arc(0, 0, s * (0.3 + (i % 3) * 0.04), a, a + 0.25); g.stroke(); } // speed streaks
});
const sparkTex = () => tex('spark', 128, (g, s) => {
  g.translate(s / 2, s / 2);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.5);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.2, 'rgba(255,255,240,0.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4); const L = i % 2 ? s * 0.28 : s * 0.48;
    g.beginPath(); g.moveTo(0, -L); g.lineTo(s * 0.035, 0); g.lineTo(0, L); g.lineTo(-s * 0.035, 0); g.closePath();
    g.fillStyle = grd; g.fill();
  }
});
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
const flameTex = () => tex('flame', 64, (g, s) => {
  const grd = g.createRadialGradient(s / 2, s * 0.65, 0, s / 2, s * 0.6, s * 0.5);
  grd.addColorStop(0, 'rgba(10,10,14,1)'); grd.addColorStop(0.6, 'rgba(20,20,28,0.8)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.beginPath(); g.moveTo(s / 2, 0); g.quadraticCurveTo(s, s * 0.6, s / 2, s); g.quadraticCurveTo(0, s * 0.6, s / 2, 0); g.fill();
});

const quad = new THREE.PlaneGeometry(1, 1);

export class AnimeFx {
  constructor(scene) {
    this.scene = scene;
    const make = (n, factory) => Array.from({ length: n }, () => { const o = factory(); o.visible = false; o.userData = { t: 0, life: 1 }; scene.add(o); return o; });
    // one fixed material per layer (dark core / bright edge / plain): swapping maps at runtime forces shader recompiles
    const slashMat = (core, blending) => new THREE.MeshBasicMaterial({ map: slashTex(core), blending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.slashPools = {
      dark: make(6, () => new THREE.Mesh(quad, slashMat('#101014', THREE.NormalBlending))),
      edge: make(6, () => new THREE.Mesh(quad, slashMat('#e8ffe8', THREE.AdditiveBlending))),
      plain: make(4, () => new THREE.Mesh(quad, slashMat('#fff6d8', THREE.AdditiveBlending))),
    };
    this.slashes = [...this.slashPools.dark, ...this.slashPools.edge, ...this.slashPools.plain];
    this.sparks = make(16, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
    this.puffs = make(24, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), depthWrite: false, transparent: true })));
    this.flames = make(24, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex(), depthWrite: false, transparent: true })));
    this.circles = make(10, () => new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: circleTex('#b36bff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    this.circleMaps = new Map(); // colour -> texture (same shader, only the texture uniform changes)
    // chain whip: instanced links
    const link = new THREE.TorusGeometry(0.11, 0.035, 4, 8);
    this.chain = new THREE.InstancedMesh(link, new THREE.MeshToonMaterial({ color: 0xaab3bd }), 40);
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

  /** Two-layer slash: dark core (normal blend) + bright edge (additive) for Anti Magic; tint for others. */
  slash(x, y, z, yaw, radius, vertical = false, anti = true, flip = false) {
    for (const layer of anti ? [['dark', 0, 1], ['edge', 0, 1.08]] : [['plain', 0, 1]]) {
      const m = this.take(this.slashPools[layer[0]]);
      m.position.set(x, y, z);
      m.rotation.set(vertical ? 0 : -Math.PI / 2, yaw - Math.PI / 2, 0, 'YXZ');
      if (vertical) m.rotateZ(Math.PI / 2);
      if (flip) m.rotateZ(Math.PI);
      m.userData = { t: 0, life: 0.22, r: radius * 2.1 * layer[2], spin: flip ? -0.9 : 0.9 };
      m.scale.setScalar(m.userData.r * 0.7); m.visible = true;
    }
  }

  spark(x, y, z, color = 0xffffff, size = 1.2) {
    const s = this.take(this.sparks);
    s.position.set(x, y, z); s.material.color.setHex(color); s.material.rotation = Math.random() * Math.PI;
    s.userData = { t: 0, life: 0.18, size }; s.visible = true;
  }

  dust(x, z, count = 5, size = 0.9) {
    for (let i = 0; i < count; i++) {
      const p = this.take(this.puffs);
      const a = Math.random() * Math.PI * 2;
      p.position.set(x + Math.cos(a) * 0.3, 0.2, z + Math.sin(a) * 0.3); p.material.color.setHex(0xc9b48f); p.material.opacity = 0.7;
      p.userData = { t: 0, life: 0.55 + Math.random() * 0.2, size, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4 }; p.visible = true;
    }
  }

  /** Black Asta aura: dark flame wisps rising around the player (call every frame while active). */
  aura(x, y, z) {
    const f = this.take(this.flames);
    f.position.set(x + (Math.random() - 0.5) * 0.8, y + 0.2 + Math.random() * 1.2, z + (Math.random() - 0.5) * 0.8);
    f.material.opacity = 0.85;
    f.userData = { t: 0, life: 0.5, size: 0.5 + Math.random() * 0.4, vy: 2.2 }; f.visible = true;
  }

  /** Grimoire magic circle; ground = flat under (x,z), else facing yaw at height y. */
  magicCircle(x, y, z, radius, color = '#b36bff', duration = 0.8, ground = true, yaw = 0) {
    const c = this.take(this.circles);
    c.material.map = circleTex(color); // texture swap only (map stays non-null), no recompile
    c.position.set(x, ground ? 0.06 : y, z);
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
    for (const m of this.slashes) {
      if (!m.visible) continue;
      const u = (m.userData.t += dt) / m.userData.life;
      if (u >= 1) { m.visible = false; continue; }
      m.scale.setScalar(m.userData.r * (0.7 + 0.35 * u));
      m.rotateZ(m.userData.spin * dt * 4);
      m.material.opacity = u < 0.25 ? 1 : 1 - (u - 0.25) / 0.75;
    }
    for (const s of this.sparks) {
      if (!s.visible) continue;
      const u = (s.userData.t += dt) / s.userData.life;
      if (u >= 1) { s.visible = false; continue; }
      s.scale.setScalar(s.userData.size * Math.sin(u * Math.PI) * 1.4); s.material.opacity = 1 - u * 0.5;
    }
    for (const p of this.puffs) {
      if (!p.visible) continue;
      const u = (p.userData.t += dt) / p.userData.life;
      if (u >= 1) { p.visible = false; continue; }
      p.position.x += p.userData.vx * dt; p.position.z += p.userData.vz * dt; p.position.y += dt * 0.6;
      p.scale.setScalar(p.userData.size * (0.5 + u)); p.material.opacity = 0.7 * (1 - u);
    }
    for (const f of this.flames) {
      if (!f.visible) continue;
      const u = (f.userData.t += dt) / f.userData.life;
      if (u >= 1) { f.visible = false; continue; }
      f.position.y += f.userData.vy * dt; f.scale.set(f.userData.size * (1 - u * 0.5), f.userData.size * 1.6, 1); f.material.opacity = 0.85 * (1 - u);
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
