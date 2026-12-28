// The Waystone Hall: the 3D lobby behind the menus and the Character Codex. A vaulted stone hall with a great arched window
// onto the broken ring, braziers, banners and a rune dais where the squad waits. Original design (no franchise motifs).
// API: const l = buildLobby({ sky: true }); l.scene; l.update(dt, camera)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TEX, worldUV } from './textures.js';
import { buildSky, SKY_PRESETS } from './sky.js';
import { buildSkyline, buildGlow } from './wonders.js';
import { windTime } from './ambience.js';

const WIN = { w: 4.6, base: 1.5, h: 5.2, z: -7 }; // great window: half width, sill, height of the straight part, wall position

function bannerTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 320; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 320); bg.addColorStop(0, '#2b2148'); bg.addColorStop(1, '#171029'); g.fillStyle = bg; g.fillRect(0, 0, 128, 320);
  g.strokeStyle = '#d9a441'; g.lineWidth = 3; g.strokeRect(8, 8, 112, 304); g.lineWidth = 7; g.beginPath(); g.arc(64, 118, 34, -0.4, 4.5); g.stroke(); // the broken ring
  g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = -0.2 + i * 0.64; g.beginPath(); g.moveTo(64 + Math.cos(a) * 26, 118 + Math.sin(a) * 26); g.lineTo(64 + Math.cos(a) * 44, 118 + Math.sin(a) * 44); g.stroke(); }
  g.fillStyle = '#d9a441'; g.font = '24px Georgia'; g.textAlign = 'center'; [...'ᚱᛟᚹᛖ'].forEach((r, i) => g.fillText(r, 64, 196 + i * 28));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildLobby() {
  const scene = new THREE.Scene(), rnd = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(41), P = SKY_PRESETS.dusk;
  scene.background = new THREE.Color(0x0d0a14); scene.fog = new THREE.Fog(0x1a1424, 14, 46);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const mats = { stone: std({ map: TEX.stone(), color: 0xb9acc4 }), floor: std({ map: TEX.stone(), color: 0x8d8198, roughness: 0.72 }), wood: std({ map: TEX.planks(), color: 0xb08a6a }), gilt: std({ color: 0xc8923a, roughness: 0.35, metalness: 0.6, emissive: 0x3a2206 }), iron: std({ color: 0x2a2730, roughness: 0.5, metalness: 0.5 }), book: std({ color: 0x5a2a34 }), book2: std({ color: 0x27435a }), wax: std({ color: 0xe9dcc0, emissive: 0x6a3c10 }) };
  const B = {}; const put = (m, g, x = 0, y = 0, z = 0, ry = 0, uv = 2.4) => { g = (g.index ? g.toNonIndexed() : g).rotateY(ry).translate(x, y, z); if (uv) worldUV(g, uv); (B[m] ??= []).push(g); };

  // ---- shell: floor, window wall, side arcades, vault ribs ----
  put('floor', new THREE.BoxGeometry(26, 0.2, 30), 0, -0.1, 4);
  const arch = (w, base, h) => { const s = new THREE.Path(); s.moveTo(-w, base); s.lineTo(w, base); s.lineTo(w, base + h); s.quadraticCurveTo(w * 0.92, base + h + w * 0.85, 0, base + h + w * 1.25); s.quadraticCurveTo(-w * 0.92, base + h + w * 0.85, -w, base + h); return s; };
  const wall = new THREE.Shape([[-13, 0], [13, 0], [13, 17], [-13, 17]].map(([x, y]) => new THREE.Vector2(x, y))); wall.holes.push(arch(WIN.w, WIN.base, WIN.h));
  put('stone', new THREE.ExtrudeGeometry(wall, { depth: 1, bevelEnabled: false, curveSegments: 20 }), 0, 0, WIN.z - 1);
  const frame = arch(WIN.w + 0.35, WIN.base - 0.3, WIN.h), fs = new THREE.Shape(frame.getPoints(20)); fs.holes.push(arch(WIN.w - 0.05, WIN.base, WIN.h));
  put('stone', new THREE.ExtrudeGeometry(fs, { depth: 0.35, bevelEnabled: false, curveSegments: 20 }), 0, 0, WIN.z, 0, 1.2);
  for (const x of [-2.3, 0, 2.3]) put('iron', new THREE.BoxGeometry(0.11, WIN.h + (x ? 4.2 : 5.6), 0.12), x, WIN.base + (WIN.h + (x ? 4.2 : 5.6)) / 2, WIN.z - 0.4);
  for (const y of [3.4, 5.3, 7.1]) put('iron', new THREE.BoxGeometry(WIN.w * 2, 0.08, 0.1), 0, y, WIN.z - 0.4);
  for (const s of [-1, 1]) {
    put('stone', new THREE.BoxGeometry(1, 17, 30), s * 11.5, 8.5, 4);
    for (const z of [-5.2, -0.6, 4, 8.6]) {
      put('stone', new THREE.CylinderGeometry(0.5, 0.56, 7, 14), s * 7.4, 4, z); put('stone', new THREE.CylinderGeometry(0.62, 0.85, 0.6, 8), s * 7.4, 0.3, z); put('stone', new THREE.CylinderGeometry(0.95, 0.56, 0.7, 8), s * 7.4, 7.7, z); put('gilt', new THREE.TorusGeometry(0.57, 0.05, 6, 20).rotateX(Math.PI / 2), s * 7.4, 7.3, z, 0, 0);
    }
  }
  for (const z of [-5.2, -0.6, 4, 8.6]) put('stone', new THREE.TorusGeometry(7.4, 0.34, 6, 28, Math.PI).scale(1, 0.95, 1.3), 0, 8, z, 0, 1.6);
  // ---- rune dais ----
  put('stone', new THREE.CylinderGeometry(4.3, 4.5, 0.14, 48), 0, 0.07, 0, 0, 1.8); put('floor', new THREE.CylinderGeometry(3.7, 3.8, 0.14, 48), 0, 0.2, 0, 0, 1.8); put('gilt', new THREE.TorusGeometry(3.74, 0.03, 6, 64).rotateX(Math.PI / 2), 0, 0.27, 0, 0, 0);
  const DAIS = 0.27, ringGeo = (R, w) => { const g = new THREE.RingGeometry(R - w, R + w, 96, 1).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((i % 97) / 96) * Math.max(1, Math.round((R * 6.28) / 5.4)), i < 97 ? 0 : 1); return g.translate(0, DAIS + 0.012, 0); };
  buildGlow(scene, [ringGeo(3.3, 0.2), ringGeo(1.5, 0.13)], 0xffc45e);
  // ---- things people left here: a war table, books, crates, candles ----
  put('wood', new THREE.BoxGeometry(2.6, 0.12, 1.2), 5.5, 0.95, 1.4, 0.35); for (const [a, b] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) put('wood', new THREE.BoxGeometry(0.13, 0.95, 0.13), 5.5 + a * 0.94 + b * 0.34, 0.47, 1.4 - a * 0.34 + b * 0.94, 0.35);
  for (let i = 0; i < 7; i++) put(i % 2 ? 'book' : 'book2', new THREE.BoxGeometry(0.34, 0.07, 0.25), 4.7 + (i > 3 ? 1.5 : 0), 1.05 + (i % 4) * 0.072, 1.6 - (i > 3 ? 0.4 : 0), rnd() * 0.8, 0);
  for (const [x, z, s, r] of [[-6.1, 1.3, 0.8, 0.2], [-6.3, 2.3, 0.65, 0.6], [-6.05, 1.35, 0.5, 0.9]]) put('wood', new THREE.BoxGeometry(s, s, s), x, s === 0.5 ? 1.05 : s / 2, z, r, 1);
  for (let i = 0; i < 16; i++) { const h = 0.1 + rnd() * 0.22, a = i < 5 ? null : (i / 11) * 6.28; put('wax', new THREE.CylinderGeometry(0.035, 0.04, h, 8), a == null ? 5.1 + i * 0.22 : -4.9 + rnd() * 0.9, (a == null ? 1.01 : 0) + h / 2, a == null ? 1.2 - i * 0.07 : -4.4 + rnd() * 0.9, 0, 0); }
  // ---- braziers ----
  const fires = [[-4.9, -2.6], [4.9, -2.6], [-5.4, 3.6], [5.4, 4.6]];
  for (const [x, z] of fires) { put('iron', new THREE.CylinderGeometry(0.42, 0.2, 0.34, 10, 1, true), x, 1.3, z, 0, 0); put('iron', new THREE.TorusGeometry(0.42, 0.035, 6, 18).rotateX(Math.PI / 2), x, 1.47, z, 0, 0); for (let k = 0; k < 3; k++) { const a = k * 2.094; put('iron', new THREE.CylinderGeometry(0.03, 0.04, 1.3, 6).rotateZ(0.2).translate(0.2, 0, 0).rotateY(a), x, 0.62, z, 0, 0); } }
  for (const k in B) { const m = new THREE.Mesh(mergeGeometries(B[k].map((g) => { if (g.attributes.uv == null) worldUV(g, 1); return g; })), mats[k]); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); }
  // ---- banners between the columns ----
  const cloth = new THREE.PlaneGeometry(1.5, 3.8, 10, 10), cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 7) * 0.05 * (0.4 - cp.getY(i) / 6)); cloth.computeVertexNormals();
  const bm = std({ map: bannerTexture(), side: THREE.DoubleSide, roughness: 0.95 }), banners = [];
  for (const [x, y, z, ry] of [[-6.3, 5, -6.7, 0], [6.3, 5, -6.7, 0], [-10.8, 5, 1.7, Math.PI / 2], [10.8, 5, 1.7, -Math.PI / 2]]) { const b = new THREE.Mesh(cloth, bm); b.position.set(x, y, z); b.rotation.y = ry; scene.add(b); banners.push(b); }

  // ---- outside: sunset, the broken ring centred in the window ----
  const sunDir = new THREE.Vector3(0.12, 0.42, -0.9).normalize(), outside = new THREE.Group(); outside.rotation.y = -0.4; scene.add(outside);
  buildSky(scene, 'dusk', new THREE.Vector3(0.22, 0.16, -0.96).normalize());
  buildSkyline(outside, { haze: P.horizon, rock: P.rock, glow: P.runes, sunDir: new THREE.Vector3(0.5, 0.5, 0.4).normalize(), rnd });
  // ---- light: sunset behind the squad (rim + long shadows), soft key in front, fire at the sides ----
  const sun = new THREE.DirectionalLight(0xffb070, 2.6); sun.position.copy(sunDir).multiplyScalar(20); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 });
  const key = new THREE.DirectionalLight(0xffe6cf, 1.9); key.position.set(-3.5, 4.2, 7);
  scene.add(sun, key, new THREE.HemisphereLight(0x8d86c8, 0x3a2a26, 1.0));
  const lamps = fires.slice(0, 2).map(([x, z]) => { const l = new THREE.PointLight(0xff8a3c, 22, 11, 1.7); l.position.set(x, 2, z + 0.3); scene.add(l); return l; });
  const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: windTime },
    vertexShader: 'varying vec2 v; varying float k; void main() { v = uv; k = modelMatrix[3].x + modelMatrix[3].z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; varying vec2 v; varying float k;
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
      void main() { vec2 p = v; float w = n(vec2(p.x * 4.0 + k, p.y * 3.0 - t * 2.6)) + 0.5 * n(vec2(p.x * 9.0, p.y * 7.0 - t * 4.2 + k)); p.x += (w - 0.75) * 0.35 * p.y;
        float body = smoothstep(0.42 * (1.0 - p.y) + 0.02, 0.0, abs(p.x - 0.5)) * smoothstep(0.0, 0.12, p.y) * smoothstep(1.0, 0.35, p.y + (w - 0.7) * 0.5);
        gl_FragColor = vec4(mix(vec3(1.0, 0.28, 0.05), vec3(1.0, 0.86, 0.5), body), body); }` });
  const flames = fires.map(([x, z]) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.25), flameMat); f.position.set(x, 1.95, z); scene.add(f); return f; });
  // light shafts through the window + dust drifting in them
  const shaft = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { gl_FragColor = vec4(1.0, 0.72, 0.45, 0.075 * smoothstep(0.0, 0.7, v.y) * sin(v.x * 3.1416)); }' });
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 11), shaft); s.position.set(-3.7 + i * 1.85, 3.6, -3); s.rotation.set(-0.95, 0, 0.05 * (i - 2)); s.renderOrder = 3; scene.add(s); }
  const dust = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) dust.set([(rnd() - 0.5) * 12, rnd() * 6, -6 + rnd() * 11], i * 3);
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dust, 3)), new THREE.PointsMaterial({ color: 0xffcf96, size: 0.022, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);

  let t = 0;
  return { scene, floorY: DAIS, update(dt, camera) {
    t += dt; windTime.value += dt;
    lamps.forEach((l, i) => { l.intensity = 22 + Math.sin(t * 9 + i * 2) * 2.2 + Math.sin(t * 17.3 + i) * 1.8; });
    for (const f of flames) f.rotation.y = Math.atan2(camera.position.x - f.position.x, camera.position.z - f.position.z);
    banners.forEach((b, i) => { b.rotation.x = Math.sin(t * 0.7 + i * 1.7) * 0.018; }); motes.position.set(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.17) * 0.3, 0);
  }, dispose() { scene.traverse((o) => o.geometry?.dispose()); sun.shadow.map?.dispose(); } };
}
