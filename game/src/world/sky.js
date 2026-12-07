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
  vec3 col = h > 0.0 ? mix(horizon, top, pow(h, 0.55)) : mix(horizon, bottom, pow(-h, 0.4));
  float sun = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
  col += sunColor * (pow(sun, 400.0) * 1.5 + pow(sun, 12.0) * 0.35);
  gl_FragColor = vec4(col, 1.0);
}`;

export const SKY_PRESETS = {
  dusk: { top: 0x4a6fb3, horizon: 0xffb47a, bottom: 0x6b5a6e, sun: 0xffd2a0, mountains: [0x8c7f9e, 0x6f6888], cloud: 0xffe0cc },
  night: { top: 0x0b1230, horizon: 0x3c3a72, bottom: 0x12182a, sun: 0xd6e6ff, mountains: [0x262c4c, 0x1e2440], cloud: 0x7c88b4 }, // moonlit
  day: { top: 0x3f8fe0, horizon: 0xcfe9ff, bottom: 0x7c9a6a, sun: 0xfff6e0, mountains: [0x8fa8c0, 0x7891ab], cloud: 0xffffff },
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

  // mountains: two jagged rings, the far one lighter (aerial perspective)
  const rings = [];
  for (let ring = 0; ring < 2; ring++) {
    const R = 150 + ring * 40, n = 64, pos = [], col = [];
    const c = new THREE.Color(p.mountains[ring]);
    let s = 7 + ring * 13;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const heights = Array.from({ length: n }, (_, i) => 10 + rnd() * 22 + Math.sin(i * 0.7 + ring) * 8 + (i % 9 === 0 ? 18 : 0));
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const h0 = heights[i], h1 = heights[(i + 1) % n];
      const v = [[Math.sin(a0) * R, -2, Math.cos(a0) * R], [Math.sin(a1) * R, -2, Math.cos(a1) * R], [Math.sin(a1) * R, h1, Math.cos(a1) * R], [Math.sin(a0) * R, h0, Math.cos(a0) * R]];
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...v[k]); const shade = v[k][1] > 5 ? 1.1 : 0.85; col.push(c.r * shade, c.g * shade, c.b * shade); }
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
