// What makes this world ours (docs/ART_DIRECTION.md "Living spellbook"): colossal broken rings and floating isles on the
// skyline, rune lines glowing in the paths, and carved waystones. Original designs, no franchise motifs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { windTime } from './ambience.js';

const GLYPHS = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
let runeTex = null;
function runes() {
  if (runeTex) return runeTex;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 64);
  g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 3; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center';
  for (let i = 0; i < 24; i++) g.fillText(GLYPHS[i], 21 + i * 42.6, 44);
  for (const y of [5, 59]) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  runeTex = new THREE.CanvasTexture(c); runeTex.wrapS = THREE.RepeatWrapping; runeTex.anisotropy = 4;
  return runeTex;
}

/** Additive rune strip; a pulse of light travels along it. */
function runeMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3,
    uniforms: { map: { value: runes() }, uTime: windTime, uColor: { value: new THREE.Color(color).convertLinearToSRGB() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
      void main() { float a = texture2D(map, vUv).r; float p = 0.5 + 0.5 * sin(vUv.x * 5.0 - uTime * 1.4); gl_FragColor = vec4(uColor, a * (0.16 + 0.6 * p * p * p)); }`,
  });
}

/** Flat strip on the ground from (x1,z1) to (x2,z2). */
function strip(x1, z1, x2, z2, w = 0.34) {
  const len = Math.hypot(x2 - x1, z2 - z1), g = new THREE.PlaneGeometry(len, w).rotateX(-Math.PI / 2), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 5.4);
  return g.rotateY(-Math.atan2(z2 - z1, x2 - x1)).translate((x1 + x2) / 2, 0.03, (z1 + z2) / 2);
}

/** Tall leaning waystone with a gilt cap; the carved faces glow. */
function waystone(k, x, z, h, ry, glow) {
  const g = new THREE.CylinderGeometry(0.3, 0.52, h, 5, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getY(i) / h + 0.5; p.setX(i, p.getX(i) + u * u * 0.28); }
  g.computeVertexNormals();
  k.put('stone', g, x, h / 2 - 0.1, z, ry, 1.6);
  k.put('stone', new THREE.CylinderGeometry(0.75, 0.9, 0.24, 7), x, 0.12, z, ry, 1.2);
  k.put('gilt', new THREE.TorusGeometry(0.4, 0.05, 5, 5).rotateX(Math.PI / 2), x + Math.cos(ry) * 0.12, h * 0.72, z - Math.sin(ry) * 0.12, ry, 1);
  k.put('gilt', new THREE.OctahedronGeometry(0.2).scale(1, 1.7, 1), x + Math.cos(ry) * 0.28, h + 0.3, z - Math.sin(ry) * 0.28, ry, 1);
  k.collide(x, z, 1, 1, h);
  const band = new THREE.CylinderGeometry(0.5, 0.56, 0.32, 5, 1, true).rotateY(ry).translate(x + Math.cos(ry) * 0.05, h * 0.42, z - Math.sin(ry) * 0.05);
  const uv = band.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.6);
  glow.push(band);
}

/** Village-side pieces: rune lines beside every path, waystones where asked (layout.waystones). Call before merging the kit. */
export function placeWonders(kit, L) {
  const glow = [];
  for (const p of L.paths || []) {
    if (Math.min(p.w, p.d) > 8) { // a plaza gets a rune circle
      const R = Math.min(p.w, p.d) * 0.36, g = new THREE.RingGeometry(R - 0.24, R + 0.24, 72, 1).rotateX(-Math.PI / 2), pos = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) { const j = i % 73; uv.setXY(i, (j / 72) * Math.round(R * 6.28 / 5.4), i < 73 ? 0 : 1); }
      glow.push(g.translate(p.x, 0.03, p.z)); continue;
    }
    if (Math.max(p.w, p.d) < 10) continue;
    if (p.d > p.w) glow.push(strip(p.x, p.z - p.d / 2, p.x, p.z + p.d / 2)); else glow.push(strip(p.x - p.w / 2, p.z, p.x + p.w / 2, p.z));
  }
  for (const [i, w] of (L.waystones || []).entries()) waystone(kit, w.x, w.z, w.h ?? 3.6, w.ry ?? i * 1.3, glow);
  return glow;
}

export function buildGlow(scene, geos, color) {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos.map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('normal'); return n; })), runeMaterial(color));
  m.renderOrder = 2; scene.add(m); return m;
}

/** Skyline: a broken ring you can see from anywhere, a smaller fallen one, and drifting isles. Hazed by hand (fog-free backdrop). */
export function buildSkyline(scene, { haze, rock, glow, sunDir, rnd }) {
  const H = new THREE.Color(haze), C = new THREE.Color(rock), G = new THREE.Color(0x7fa262).lerp(H, 0.42), n = new THREE.Vector3(), c = new THREE.Color();
  const shade = (g, dist, top) => { // baked light + aerial haze, denser near the ground
    if (g.index) g = g.toNonIndexed();
    g.computeVertexNormals(); g.deleteAttribute('uv');
    const p = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(nn, i);
      const l = 0.55 + 0.5 * Math.max(0, n.dot(sunDir)) + 0.15 * n.y;
      c.copy(top && n.y > 0.55 ? G : C).multiplyScalar(l).lerp(H, Math.min(0.92, dist + 0.4 * Math.max(0, 1 - p.getY(i) / 22)));
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const rough = (g, amt) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.sin(x * 1.7 + y * 2.3 + z * 1.1) * amt; p.setXYZ(i, x + k, y + k * 0.6, z - k); } return g; };
  const parts = [], bands = [];
  const ring = (R, tube, arc, rot, x, y, z, ry, haze2) => {
    const place = (g) => g.rotateZ(rot).rotateY(ry).translate(x, y, z);
    parts.push(shade(place(rough(new THREE.TorusGeometry(R, tube, 4, 56, arc), 0.5)), haze2));
    for (let i = 1; i < 11; i++) { const a = (i / 11) * arc; parts.push(shade(place(new THREE.BoxGeometry(tube * 3.1, tube * 0.7, tube * 2.5).rotateZ(a).translate(Math.cos(a) * R, Math.sin(a) * R, 0)), haze2)); }
    const g = new THREE.RingGeometry(R - tube * 0.55, R + tube * 0.55, 80, 1, 0, arc), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((i % 81) / 80) * 3, i < 81 ? 0 : 1);
    const back = g.clone();
    bands.push(place(g.translate(0, 0, tube * 1.15)), place(back.translate(0, 0, -tube * 1.15)));
  };
  ring(46, 4.2, Math.PI * 1.55, -0.55, -52, 30, -122, 0.38, 0.4);
  ring(24, 2.8, Math.PI * 1.2, 0.5, 108, 8, -62, -1.05, 0.44);
  const isles = new THREE.Group(), isleGeo = [];
  for (const [x, y, z, r] of [[46, 44, -112, 11], [66, 58, -128, 6], [30, 60, -138, 4.5], [-112, 40, -18, 9], [-98, 54, 26, 5], [92, 42, 66, 8], [-40, 50, 118, 9]]) {
    const top = rough(new THREE.CylinderGeometry(r, r * 0.86, r * 0.22, 11, 1), 0.3), under = rough(new THREE.ConeGeometry(r * 0.88, r * 1.5, 9, 4).rotateX(Math.PI).translate(0, -r * 0.84, 0), 0.55);
    isleGeo.push(shade(top.translate(x, y, z), 0.32, true), shade(under.translate(x, y, z), 0.36));
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, q = rnd() * r * 0.6, s = r * (0.14 + rnd() * 0.12); isleGeo.push(shade(new THREE.ConeGeometry(s, s * 3, 6).translate(x + Math.cos(a) * q, y + s * 1.4, z + Math.sin(a) * q), 0.42)); }
  }
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const land = new THREE.Mesh(mergeGeometries(parts), mat);
  isles.add(new THREE.Mesh(mergeGeometries(isleGeo), mat));
  scene.add(land, isles);
  buildGlow(scene, bands, glow);
  return { isles };
}
