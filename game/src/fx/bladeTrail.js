// Ribbon swept by the real blade: samples the sword's edge every frame, smooths it, and draws torn ink with a burning rim.
import * as THREE from 'three';
import { fxMaterial } from './glsl.js';

const N = 14, SUB = 4, COLS = (N - 1) * SUB + 1, LIFE = 0.2;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export class BladeTrail {
  constructor(scene, weapon) {
    this.w = weapon; this.data = new Float32Array(N * 7); this.n = 0; this.power = 0; // rows: base xyz, tip xyz, age
    const g = this.geo = new THREE.BufferGeometry(), idx = [];
    this.pos = new THREE.BufferAttribute(new Float32Array(COLS * 6), 3).setUsage(THREE.DynamicDrawUsage); this.uv = new THREE.BufferAttribute(new Float32Array(COLS * 4), 2).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < COLS - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.uv); g.setIndex(idx);
    this.mat = fxMaterial(`uniform float uPower; void main() {
      float age = vUv.x, across = vUv.y, n = fbm(vec2(age * 5.0 + uTime * 2.0, across * 9.0)), tear = smoothstep(age * 1.15 - 0.12, age * 1.15 + 0.2, n * 0.75 + across * 0.45);
      float body = tear * smoothstep(0.0, 0.25, across) * (1.0 - age), rim = smoothstep(0.8, 0.97, across) * (1.0 - age * age), vein = smoothstep(0.62, 0.8, ns(vec2(age * 3.0 - uTime * 4.0, across * 22.0))) * body;
      vec3 light = uHot * (rim * 1.5 + vein * 0.8) + vec3(1.0) * pow(rim, 3.0); float a = body * 0.72;
      gl_FragColor = vec4(uInk * a + light, a) * uPower; }`, { uPower: 0 });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; scene.add(this.mesh);
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
  }

  update(dt, active, hot, ink) {
    const D = this.data; this.power = active ? 1 : Math.max(0, this.power - dt * 6);
    for (let i = 0; i < this.n; i++) D[i * 7 + 6] += dt;
    while (this.n && D[(this.n - 1) * 7 + 6] > LIFE) this.n--;
    if (active && dt > 0) { // newest sample goes first
      this.w.updateWorldMatrix(true, false); this._a.set(0, this.w.userData.base, 0).applyMatrix4(this.w.matrixWorld); this._b.set(0.05, this.w.userData.tip, 0).applyMatrix4(this.w.matrixWorld);
      D.copyWithin(7, 0, (N - 1) * 7); D[0] = this._a.x; D[1] = this._a.y; D[2] = this._a.z; D[3] = this._b.x; D[4] = this._b.y; D[5] = this._b.z; D[6] = 0; this.n = Math.min(N, this.n + 1);
    }
    const on = this.mesh.visible = this.n > 2 && this.power > 0; if (!on) return;
    const P = this.pos.array, U = this.uv.array, m = this.n; let c = 0;
    for (let i = 0; i < m - 1; i++) for (let s = 0; s < SUB; s++) {
      const t = s / SUB, i0 = Math.max(0, i - 1) * 7, i1 = i * 7, i2 = (i + 1) * 7, i3 = Math.min(m - 1, i + 2) * 7, age = Math.min(1, (D[i1 + 6] + (D[i2 + 6] - D[i1 + 6]) * t) / LIFE);
      for (let k = 0; k < 6; k++) P[c * 6 + k] = cr(D[i0 + k], D[i1 + k], D[i2 + k], D[i3 + k], t);
      U[c * 4] = age; U[c * 4 + 1] = 0; U[c * 4 + 2] = age; U[c * 4 + 3] = 1; c++;
    }
    this.geo.setDrawRange(0, Math.max(0, c - 1) * 6); this.pos.needsUpdate = this.uv.needsUpdate = true;
    this.mat.uniforms.uPower.value = this.power; this.mat.uniforms.uHot.value.setHex(hot); this.mat.uniforms.uInk.value.setHex(ink);
  }
}
