// World animation: wind (vertex shader on grass/wheat/trees), fireflies, falling leaves, chimney smoke,
// circling birds, flickering lanterns, shimmering water, drifting clouds and the turning windmill.
// Everything is GPU-side or pooled; one update(dt) per frame.
import * as THREE from 'three';
import { loadProp } from '../characters/propModels.js';

export const windTime = { value: 0 };

/**
 * Add wind sway to a material. mode 'tuft' = bend by local height (instanced grass/wheat),
 * 'tree' = bend by world height above `base` (merged foliage, imported trees).
 */
export function applyWind(material, { amp = 0.08, freq = 1.6, mode = 'tuft', base = 1.5, scale = 0.25 } = {}) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    prev?.call(material, s, r);
    s.uniforms.uWindTime = windTime;
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'uniform float uWindTime;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wWorld = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wWorld = instanceMatrix * wWorld;
        #endif
        wWorld = modelMatrix * wWorld;
        float wH = ${mode === 'tuft' ? `max(position.y, 0.0) * ${scale.toFixed(3)} * 4.0` : `clamp((wWorld.y - ${base.toFixed(2)}) * ${scale.toFixed(3)}, 0.0, 1.0)`};
        float wPh = uWindTime * ${freq.toFixed(2)} + wWorld.x * 0.35 + wWorld.z * 0.27;
        transformed.x += (sin(wPh) + 0.4 * sin(wPh * 2.3)) * ${amp.toFixed(3)} * wH;
        transformed.z += cos(wPh * 0.8) * ${(amp * 0.6).toFixed(3)} * wH;`);
  };
  material.needsUpdate = true;
  material.customProgramCacheKey = () => `wind-${mode}-${amp}-${freq}`;
}

const FIREFLY_VS = `uniform float uTime; attribute float aPhase; varying float vA;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.6 + aPhase * 3.0) * 0.8; p.z += cos(uTime * 0.5 + aPhase * 5.0) * 0.8; p.y += sin(uTime * 0.9 + aPhase) * 0.35;
  vA = 0.5 + 0.5 * sin(uTime * 2.5 + aPhase * 6.28);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = 60.0 / -mv.z; gl_Position = projectionMatrix * mv;
}`;
const FIREFLY_FS = `uniform vec3 uColor; varying float vA;
void main() { vec2 c = gl_PointCoord - 0.5; float d = dot(c, c); if (d > 0.25) discard; gl_FragColor = vec4(uColor, vA * vA * (1.0 - d * 4.0)); }`;

const LEAF_VS = `uniform float uTime; attribute float aPhase; attribute vec3 aColor; varying vec3 vC;
void main() {
  vec3 p = position;
  float fall = mod(uTime * (0.45 + aPhase * 0.25) + aPhase * 12.0, 12.0);
  p.y = 12.0 - fall; // fall from 12 m and loop
  p.x += sin(uTime * 1.3 + aPhase * 9.0) * 1.2 + fall * 0.35; p.z += cos(uTime * 1.1 + aPhase * 7.0) * 0.8;
  vC = aColor;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp(45.0 / -mv.z, 1.0, 9.0); gl_Position = projectionMatrix * mv; // capped: flakes near the lens stay small
}`;
const LEAF_FS = `varying vec3 vC; void main() { vec2 c = gl_PointCoord - 0.5; if (abs(c.x) + abs(c.y) * 1.6 > 0.5) discard; gl_FragColor = vec4(vC, 1.0); }`;

function points(scene, count, area, vs, fs, uniforms, extra) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = area.x + (Math.random() - 0.5) * area.w; pos[i * 3 + 1] = area.y0 + Math.random() * area.h; pos[i * 3 + 2] = area.z + (Math.random() - 0.5) * area.d;
    ph[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  extra?.(g, count);
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, transparent: true, depthWrite: false,
    blending: uniforms.uColor ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.frustumCulled = false; scene.add(m); return m;
}

export class Ambience {
  /** opts: { mats (arena materials), sky (group), chimneys [[x,y,z]...], windmill {x,z,ry,scale} } */
  constructor(scene, opts) {
    this.t = 0; this.mats = opts.mats; this.sky = opts.sky; this.isles = opts.isles;
    const time = { value: 0 }; this.time = time;
    const snow = opts.weather === 'snow';
    this.fireflies = snow ? null : points(scene, 90, { x: 0, z: 2, w: 50, d: 50, y0: 0.4, h: 2.6 }, FIREFLY_VS, FIREFLY_FS, { uTime: time, uColor: { value: new THREE.Color(0xd9ff8a) } });
    // falling leaves at Hage, snowfall at Sosshi (same shader, white palette, more flakes)
    this.leaves = points(scene, snow ? 220 : 46, { x: 0, z: 0, w: 56, d: 56, y0: 0, h: 1 }, LEAF_VS, LEAF_FS, { uTime: time }, (g, n) => {
      const c = new Float32Array(n * 3), pal = snow ? [[0.92, 0.96, 1], [0.85, 0.92, 1], [1, 1, 1]] : [[0.85, 0.45, 0.15], [0.9, 0.7, 0.2], [0.45, 0.6, 0.2]];
      for (let i = 0; i < n; i++) c.set(pal[i % 3], i * 3);
      g.setAttribute('aColor', new THREE.BufferAttribute(c, 3));
    });
    // chimney smoke: puff sprites per chimney
    const puffTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32); grd.addColorStop(0, 'rgba(225,215,205,0.75)'); grd.addColorStop(1, 'rgba(225,215,205,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
    this.smoke = [];
    for (const [x, y, z] of opts.chimneys || []) for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }));
      s.userData = { x, y, z, t: i / 5 }; scene.add(s); this.smoke.push(s);
    }
    // birds: two-wing V shapes circling high above the square
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.15, 0, 0, -0.15, 0.7, 0, -0.05], 3));
    wing.computeVertexNormals();
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a2230, side: THREE.DoubleSide, fog: false });
    this.birds = Array.from({ length: 7 }, (_, i) => {
      const b = new THREE.Group(), l = new THREE.Mesh(wing, birdMat), r = new THREE.Mesh(wing, birdMat);
      r.scale.x = -1; b.add(l, r); b.userData = { l, r, phase: i * 0.9, radius: 18 + (i % 3) * 4, h: 18 + (i % 4) * 2.5, speed: 0.18 + (i % 2) * 0.03 };
      scene.add(b); return b;
    });
    // windmill (Forma): tower + spinning sails
    if (opts.windmill) {
      const w = opts.windmill;
      Promise.all([loadProp('windmill_tower'), loadProp('windmill_sails')]).then(([tower, sails]) => {
        if (!tower || !sails) return;
        const grp = new THREE.Group(); grp.position.set(w.x, 0, w.z); grp.rotation.y = w.ry || 0; grp.scale.setScalar(w.scale || 1);
        sails.position.set(0, 5.6, 1.95); // hub mount on the tower front (+Z after Forma's Y-up export)
        grp.add(tower, sails); scene.add(grp); this.sails = sails;
      });
    }
  }

  /** Free roam: keep the drifting particles around the player (moved in big, rare steps). */
  follow(x, z) { for (const p of [this.fireflies, this.leaves]) if (p && Math.hypot(p.position.x - x, p.position.z - z) > 14) p.position.set(x, 0, z); }

  update(dt) {
    this.t += dt; windTime.value = this.t; this.time.value = this.t;
    // lanterns + windows flicker, well water shimmers
    if (this.mats?.glass) this.mats.glass.emissiveIntensity = 0.75 + Math.sin(this.t * 7.3) * 0.05 + Math.sin(this.t * 13.1) * 0.04;
    if (this.mats?.water) this.mats.water.emissive.setRGB(0.06 + Math.sin(this.t * 2) * 0.03, 0.16 + Math.sin(this.t * 2.6) * 0.04, 0.23);
    if (this.sky?.children[2]) this.sky.children[2].rotation.y += dt * 0.004; // clouds drift
    if (this.isles) this.isles.position.y = Math.sin(this.t * 0.25) * 1.2; // floating isles breathe
    if (this.sails) this.sails.rotation.z += dt * 0.55;
    for (const s of this.smoke) {
      const u = (s.userData.t = (s.userData.t + dt * 0.18) % 1);
      s.position.set(s.userData.x + u * 1.6, s.userData.y + u * 4, s.userData.z + Math.sin(u * 6 + s.userData.x) * 0.4);
      s.scale.setScalar(0.6 + u * 2.2); s.material.opacity = 0.65 * (1 - u) * Math.min(1, u * 6);
    }
    for (const b of this.birds) {
      const d = b.userData, a = this.t * d.speed + d.phase;
      b.position.set(Math.cos(a) * d.radius, d.h + Math.sin(this.t * 0.7 + d.phase) * 1.2, Math.sin(a) * d.radius - 4);
      b.rotation.y = -a; // face along the circle
      const flap = Math.sin(this.t * 9 + d.phase * 3) * 0.6;
      d.l.rotation.z = flap; d.r.rotation.z = -flap;
    }
  }
}
