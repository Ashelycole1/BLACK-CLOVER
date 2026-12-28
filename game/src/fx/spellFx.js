// Shader effects: cutting arcs, impact flares, shockwaves, burning ground cracks, debris, rush cones, gusts, aura shell.
// Everything is pooled and invisible (free) until used.
import * as THREE from 'three';
import { fxMaterial, BILLBOARD } from './glsl.js';

const quad = new THREE.PlaneGeometry(1, 1), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const FRAG = {
  // crescent that sweeps open, tears apart and leaves an ink edge
  arc: `uniform float uDir; void main() { vec2 p = (vUv - 0.5) * 2.0; p.y *= uDir; float r = length(p), a = atan(p.y, p.x), span = 1.45, head = mix(-span, span * 1.25, smoothstep(0.0, 0.42, uU));
    float along = (head - a) / (span * 2.0), n = fbm(vec2(a * 3.0 + uSeed, r * 14.0)), taper = pow(max(0.0, 1.0 - abs(a) / span), 0.55), inner = 0.92 - 0.34 * taper;
    float band = smoothstep(inner, inner + 0.05, r) * smoothstep(0.96, 0.93, r) * step(0.0, along) * step(abs(a), span), fade = 1.0 - smoothstep(0.35, 1.0, uU + (n - 0.5) * 0.5);
    float edge = smoothstep(0.84, 0.93, r) * band, lead = exp(-along * 9.0) * band, streak = smoothstep(0.55, 0.8, ns(vec2(a * 2.0 + uSeed, r * 46.0))) * band;
    float A = band * 0.78 * fade; gl_FragColor = vec4(uInk * A + (uHot * (edge * 1.3 + streak * 0.55 + lead * 0.9) + vec3(1.0) * (pow(edge, 4.0) + lead * 0.6)) * fade, A); }`,
  // hit flare: hard needles, a broken ring and an ink splash behind
  flare: `uniform float uHeavy; void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x), e = 1.0 - pow(1.0 - uU, 3.0), f = 1.0 - uU;
    float k = h21(vec2(floor((a + 3.1416) * 2.23), uSeed)), needle = pow(abs(cos(a * 7.0 + uSeed)), 60.0) * (0.45 + k) + pow(abs(cos(a * 2.0 + uSeed * 2.0)), 180.0) * (1.0 + uHeavy);
    float line = needle * smoothstep(e * 1.05, e * 0.3, r) * smoothstep(uU * 0.75, uU * 0.75 + 0.2, r + 0.05), core = exp(-r * r * (70.0 + uU * 160.0)) * f;
    float ring = smoothstep(0.09, 0.0, abs(r - e * 0.72)) * f * smoothstep(0.35, 0.6, ns(vec2(a * 4.0, uSeed))), ink = smoothstep(0.5, 0.62, fbm(p * 4.0 + uSeed) + (0.55 - r) * 0.8) * f * smoothstep(1.0, 0.5, r) * 0.7 * uHeavy;
    vec3 L = uHot * (line * 1.4 + ring * 0.9 + core * 1.1) * f + vec3(1.0) * (core * 0.8 + line * line * f); gl_FragColor = vec4(uInk * ink + L, ink); }`,
  // ground shockwave: bright lip, dragged dust, dark wake
  wave: `void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x), e = 1.0 - pow(1.0 - uU, 2.4), f = 1.0 - uU, n = fbm(vec2(a * 5.0 + uSeed, r * 5.0 - uU * 3.0));
    float lip = smoothstep(0.07 + n * 0.05, 0.0, abs(r - e * 0.93)), wake = smoothstep(e * 0.93, e * 0.5, r) * smoothstep(e * 0.12, e * 0.93, r) * smoothstep(0.36, 0.7, n + 0.12) * step(r, e);
    float spokes = pow(abs(sin(a * 11.0 + uSeed)), 30.0) * smoothstep(e, e * 0.4, r) * step(r, e); float A = wake * f * 0.5; gl_FragColor = vec4(uInk * A + uHot * (lip * 1.5 + spokes * 0.5) * f * f + vec3(1.0) * lip * lip * f * 0.6, A); }`,
  // fissures: jagged radial cracks that glow, then cool
  crack: `void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x) + (fbm(p * 4.0 + uSeed) - 0.5) * 1.1, open = smoothstep(0.0, 0.05, uU), id = floor((a + 3.1416) / 6.2832 * 11.0), c = fract((a + 3.1416) / 6.2832 * 11.0) - 0.5;
    float len = (0.5 + 0.5 * h21(vec2(id, uSeed))) * open, w = (1.0 - r / max(len, 0.01)) * 0.13 / max(r, 0.12) * 0.35, line = smoothstep(w, w * 0.4, abs(c)) * step(r, len), pit = smoothstep(0.26, 0.05, r + (fbm(p * 9.0) - 0.5) * 0.2);
    float dark = max(line, pit) * (1.0 - smoothstep(0.75, 1.0, uU)), heat = (1.0 - smoothstep(0.0, 0.5, uU)); float glow = smoothstep(w * 3.0, 0.0, abs(c)) * step(r, len) * heat;
    float A = dark * 0.88; gl_FragColor = vec4(uInk * 0.6 * A + uHot * (line * heat * 1.3 + glow * 0.5 + pit * heat), A); }`,
  // sheath of torn air around a dash
  rush: `void main() { float n = ns(vec2(vUv.x * 26.0, vUv.y * 2.2 + uTime * 9.0 + uSeed)), s = smoothstep(0.62, 0.92, n), end = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.55, vUv.y), f = 1.0 - uU, tipL = smoothstep(0.75, 1.0, vUv.y); float A = s * end * f * 0.35; gl_FragColor = vec4(uInk * A + (uHot * s * 0.9 + vec3(tipL * 0.4)) * end * f, A); }`,
  // rising coil of wind
  gust: `void main() { float t = vUv.x * 6.2832, y = vUv.y, line = smoothstep(0.1, 0.0, abs(fract(vUv.x * 2.0 - y * 1.6 - uTime * 1.8 + uSeed) - 0.5) * (0.5 + y)), n = ns(vec2(t * 2.0, y * 8.0 - uTime * 6.0)); float f = (1.0 - uU) * smoothstep(0.0, 0.15, y) * (1.0 - y), k = line * (0.4 + n); gl_FragColor = vec4(mix(uHot, vec3(1.0), 0.55) * k * f * 0.9, k * f * 0.1); }`,
  // transformation aura: ink flame licking upward with ember veins
  aura: `void main() { float y = vUv.y, a = vUv.x * 6.2832; vec2 q = vec2(cos(a), sin(a)) * 1.5; float n = fbm(vec2(q.x + q.y * 1.7 + uSeed, y * 2.6 - uTime * 2.3) + q.yx * 0.6), flame = smoothstep(y * 0.9 + 0.12, y * 0.9 + 0.32, n), vein = smoothstep(0.05, 0.0, abs(n - y * 0.9 - 0.2)); float k = smoothstep(0.0, 0.08, y) * uU, A = flame * k * 0.62; gl_FragColor = vec4(uInk * A + uHot * vein * k * 1.1, A); }`,
};

export class SpellFx {
  constructor(scene, floor = () => 0) {
    this.floor = floor; this.live = [];
    const pool = (n, geo, frag, opts, extra) => Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, fxMaterial(FRAG[frag], extra, opts)); m.visible = false; m.renderOrder = 5; m.userData = { t: 0, life: 1 }; scene.add(m); return m; });
    const decal = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 };
    this.arcs = pool(8, quad, 'arc', {}, { uDir: 1 }); this.flares = pool(12, quad, 'flare', { vs: BILLBOARD }, { uHeavy: 0 }); this.waves = pool(6, flat, 'wave', decal); this.cracks = pool(4, flat, 'crack', decal);
    this.rushes = pool(2, new THREE.CylinderGeometry(0.25, 1.25, 4.6, 20, 1, true).rotateX(Math.PI / 2), 'rush'); this.gusts = pool(3, new THREE.CylinderGeometry(1.35, 0.55, 1, 22, 1, true).translate(0, 0.5, 0), 'gust');
    this.shell = pool(1, new THREE.CylinderGeometry(0.95, 0.62, 2.5, 26, 1, true).translate(0, 1.2, 0), 'aura')[0]; this.auraOn = 0;
    const rock = new THREE.DodecahedronGeometry(0.13); this.R = 40; this.rocks = new THREE.InstancedMesh(rock, new THREE.MeshLambertMaterial({ color: 0x6f675c }), this.R); this.rocks.frustumCulled = false; this.rocks.count = 0; scene.add(this.rocks);
    this.rk = new Float32Array(this.R * 8); this.rn = 0; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3();
  }

  play(pool, life, x, y, z, sx, sy, sz, hot, ink) {
    const m = pool.find((o) => !o.visible) ?? pool.reduce((a, b) => (a.userData.t / a.userData.life > b.userData.t / b.userData.life ? a : b)), u = m.material.uniforms;
    m.position.set(x, y, z); m.rotation.set(0, 0, 0); m.scale.set(sx, sy, sz); m.userData.t = 0; m.userData.life = life; m.userData.follow = null; m.userData.vx = m.userData.vz = 0; m.visible = true;
    u.uU.value = 0; u.uSeed.value = Math.random() * 50; if (hot != null) u.uHot.value.setHex(hot); u.uInk.value.setHex(ink ?? 0x0b0a18); if (!this.live.includes(m)) this.live.push(m); return m;
  }

  arc(x, y, z, yaw, radius, { vertical = false, flip = false, hot, ink, tilt = 0, life = 0.3 } = {}) {
    const m = this.play(this.arcs, life, x, y, z, radius * 2.15, radius * 2.15, 1, hot, ink); m.rotation.set(vertical ? 0 : -Math.PI / 2 + tilt, yaw - Math.PI / 2, 0, 'YXZ'); m.material.uniforms.uDir.value = (flip ? -1 : 1) * (vertical ? -1 : 1);
  }
  flare(x, y, z, size, hot, heavy = false) { const m = this.play(this.flares, heavy ? 0.34 : 0.22, x, y, z, size, size, size, hot); m.material.uniforms.uSpin.value = Math.random() * 6; m.material.uniforms.uHeavy.value = heavy ? 1 : 0; }
  wave(x, z, r, hot, life = 0.5, y = null, ink) { this.play(this.waves, life, x, y ?? this.floor(x, z) + 0.06, z, r * 2, 1, r * 2, hot, ink); }
  crack(x, z, r, hot) { this.play(this.cracks, 4.5, x, this.floor(x, z) + 0.05, z, r * 2, 1, r * 2, hot); }
  rush(follow, yaw, life = 0.4, hot) { const m = this.play(this.rushes, life, follow.x, follow.y + 1, follow.z, 1, 1, 1, hot); m.rotation.y = yaw; m.userData.follow = follow; m.userData.dy = 1; }
  gust(x, y, z, r, h, life = 0.55, hot = 0xcfeaf2) { this.play(this.gusts, life, x, y, z, r, h, r, hot); }
  debris(x, z, n = 14, power = 5) {
    const y = this.floor(x, z); for (let i = 0; i < n; i++) { const k = (this.rn++ % this.R) * 8, a = Math.random() * 6.283, s = power * (0.3 + Math.random() * 0.7); this.rk.set([x + Math.cos(a) * 0.5, y + 0.1, z + Math.sin(a) * 0.5, Math.cos(a) * s * 0.7, s * (0.8 + Math.random() * 0.6), Math.sin(a) * s * 0.7, 1.5 + Math.random() * 0.5, 0.5 + Math.random() * 1.5], k); }
    this.rocks.count = this.R;
  }
  /** Call every frame with the hero position while transformed (or on = false). */
  aura(p, on, hot, dt) { this.auraOn += ((on ? 1 : 0) - this.auraOn) * Math.min(1, dt * 5); const m = this.shell; m.visible = this.auraOn > 0.02; if (m.visible) { m.position.set(p.x, p.y, p.z); m.material.uniforms.uU.value = this.auraOn; m.material.uniforms.uHot.value.setHex(hot); } }

  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const m = this.live[i], d = m.userData, u = (d.t += dt) / d.life; if (u >= 1) { m.visible = false; this.live.splice(i, 1); continue; }
      m.material.uniforms.uU.value = u; if (d.follow) m.position.set(d.follow.x, d.follow.y + d.dy, d.follow.z);
    }
    if (!this.rocks.count) return; let any = false; const K = this.rk;
    for (let i = 0; i < this.R; i++) {
      const k = i * 8; if (K[k + 6] > 0) { any = true; K[k + 6] -= dt; K[k + 4] -= 17 * dt; K[k] += K[k + 3] * dt; K[k + 1] += K[k + 4] * dt; K[k + 2] += K[k + 5] * dt; const f = this.floor(K[k], K[k + 2]) + 0.07; if (K[k + 1] < f) { K[k + 1] = f; K[k + 4] *= -0.34; K[k + 3] *= 0.55; K[k + 5] *= 0.55; } }
      const s = K[k + 6] > 0 ? K[k + 7] * Math.min(1, K[k + 6] * 3) : 0; this._q.setFromEuler(this._e.set(K[k] * 4, K[k + 1] * 3, K[k + 2] * 4)); this.rocks.setMatrixAt(i, this._m.compose(this._p.set(K[k], K[k + 1], K[k + 2]), this._q, this._s.set(s, s * 0.8, s)));
    }
    this.rocks.instanceMatrix.needsUpdate = true; if (!any) this.rocks.count = 0;
  }
}
