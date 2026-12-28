// Anime-style backdrop: gradient sky dome with a soft sun glow, painted clouds (1 merged mesh),
// and a ring of distant hazy mountains. All beyond gameplay; fog-free so they read at any quality.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX } from './textures.js';

const SKY_VS = `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FS = `
uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor;
varying vec3 vDir;
void main() {
  float h = vDir.y;
  vec3 col = h > 0.0 ? mix(horizon, top, pow(h, 0.62)) : mix(horizon, bottom, pow(-h, 0.4));
  float sun = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
  col += sunColor * (pow(sun, 400.0) * 1.5 + pow(sun, 12.0) * 0.35);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export const SKY_PRESETS = {
  dusk: { top: 0x3c4f9c, horizon: 0xf6b98f, bottom: 0xe0a68a, sun: 0xffc98a, mountains: [0x6a5f92, 0x8a7ba6], cloud: 0xffd9c4, rock: 0x6b5b86, runes: 0xffc45e },
  night: { top: 0x0b1230, horizon: 0x4a4f8c, bottom: 0x2a2f58, sun: 0xd6e6ff, mountains: [0x20264a, 0x2f3664], cloud: 0x7c88b4, rock: 0x343c6c, runes: 0x74d8ff }, // moonlit
  day: { top: 0x3f8fe0, horizon: 0xcfe9ff, bottom: 0xbcd6de, sun: 0xfff6e0, mountains: [0x6f93b8, 0x93b4d0], cloud: 0xffffff, rock: 0x7f8ea6, runes: 0xffd76a },
};

export function buildSky(scene, presetName = 'dusk', sunDir = new THREE.Vector3(-0.6, 0.25, -0.75)) {
  const p = SKY_PRESETS[presetName];
  const group = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(240, 24, 14), new THREE.ShaderMaterial({
    vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(p.top) }, horizon: { value: new THREE.Color(p.horizon) },
      bottom: { value: new THREE.Color(p.bottom) }, sunDir: { value: sunDir }, sunColor: { value: new THREE.Color(p.sun) } },
  }));
  dome.renderOrder = -10;
  group.add(dome);

  // mountains: two ridgelines from layered noise, fading into the horizon colour at their feet (aerial haze)
  const rings = [], haze = new THREE.Color(p.horizon), v0 = new THREE.Color();
  for (let ring = 0; ring < 2; ring++) {
    const R = 165 + ring * 38, n = 200, pos = [], col = [], c = new THREE.Color(p.mountains[ring]);
    const ridge = (i) => { const a = ((i % n) / n) * Math.PI * 2, r = (f, o) => 1 - Math.abs(Math.sin(a * f + o)); // sharp crests
      return 8 + ring * 9 + 24 * Math.pow(r(3, ring * 2.1 + 0.4), 1.6) + 12 * r(7, ring + 1.7) + 5 * r(17, 0.6 + ring) + 2.2 * r(41, 2.2); };
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, h0 = ridge(i), h1 = ridge(i + 1);
      const v = [[Math.sin(a0) * R, -4, Math.cos(a0) * R], [Math.sin(a1) * R, -4, Math.cos(a1) * R], [Math.sin(a1) * R, h1, Math.cos(a1) * R], [Math.sin(a0) * R, h0, Math.cos(a0) * R]];
      const slope = (k) => 1 + Math.max(-0.13, Math.min(0.13, (ridge(k + 2) - ridge(k + n - 2)) * 0.016)); // light side / shade side, shared by neighbours
      const lit = [slope(i), slope(i + 1), slope(i + 1), slope(i)];
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...v[k]); v0.copy(c).multiplyScalar(lit[k]).lerp(haze, v[k][1] < 0 ? 0.96 : 0.12 + ring * 0.2); col.push(v0.r, v0.g, v0.b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    rings.push(g);
  }
  const mountains = new THREE.Mesh(mergeGeometries(rings), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  mountains.renderOrder = -9;
  group.add(mountains);

  // clouds: billboard-ish quads facing the centre, merged into one mesh
  const quads = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.sin(i * 3.1) * 0.2, R = 175, y = 38 + (i % 4) * 9, w = 40 + (i % 3) * 18;
    const q = new THREE.PlaneGeometry(w, w * 0.45);
    q.lookAt(new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)));
    q.translate(Math.sin(a) * R, y, Math.cos(a) * R);
    quads.push(q);
  }
  const clouds = new THREE.Mesh(mergeGeometries(quads), new THREE.MeshBasicMaterial({
    map: TEX.cloud(), color: p.cloud, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
  }));
  clouds.renderOrder = -8;
  group.add(clouds);
  scene.add(group);
  return group;
}
