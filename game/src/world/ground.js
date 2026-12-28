// Open-world ground: one height grid (what you see is exactly what you walk on), drawn in chunks so far ones are culled.
// Roads, paths, soil and contact shade are painted into masks: a coarse one for the whole map, a sharp one for the nearest region.
import * as THREE from 'three';
import { TEX } from './textures.js';
import { WORLD, REGIONS, ROADS, RIVER, LAKES, SITES, heightAt } from '../data/world.js';
import { windTime } from './ambience.js';

const { half: H, cell: C } = WORLD, N = (H * 2) / C, CHUNKS = 6;

function canvasMask(size, px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / size;
  g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.globalCompositeOperation = 'lighter';
  return { c, g, k, X: (v) => (v + size / 2) * k };
}
/** R = cobbles, G = bare soil, B = contact shade under walls and props. */
function paintRegion({ g, k, X }, L, boxes, ox = 0, oz = 0, fine = true) {
  const soft = (r, colour, pad, steps) => { g.fillStyle = colour; for (let i = 0; i < steps; i++) { const p = pad * (1 - (2 * i) / (steps - 1)); g.fillRect(X(ox + r.x - r.w / 2 - p), X(oz + r.z - r.d / 2 - p), (r.w + 2 * p) * k, (r.d + 2 * p) * k); } };
  for (const p of L.paths || []) { soft(p, 'rgb(52,0,0)', 0.7, 5); soft(p, 'rgb(0,26,0)', 1.7, 5); }
  for (const f of L.wheat || []) soft(f, 'rgb(0,52,0)', 0.8, 5);
  if (fine) for (const b of boxes) { if (b.minY > 0.2) continue; const w = b.maxX - b.minX, d = b.maxZ - b.minZ; soft({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, w, d }, 'rgb(0,0,40)', Math.min(1.1, 0.35 + Math.min(w, d) * 0.25), 5); }
}
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; return t; };

export class Ground {
  /** halves: region id -> half size. home: region id at the scene origin. */
  constructor(scene, world, { halves, home, layouts, tint = 0xffffff }) {
    const o = REGIONS[home]; this.ox = -o.x; this.oz = -o.z; // map -> scene
    this.h = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) this.h[j * (N + 1) + i] = heightAt(i * C - H, j * C - H, halves);
    world.terrain = (x, z) => this.at(x - this.ox, z - this.oz);
    const all = canvasMask(H * 2, 1024);
    for (const id in REGIONS) paintRegion(all, layouts[id], [], REGIONS[id].x, REGIONS[id].z, false);
    const { g, k, X } = all; g.lineJoin = g.lineCap = 'round';
    for (const r of ROADS) for (const [w, col] of [[r.w + 5, 'rgb(0,70,0)'], [r.w + 2, 'rgb(0,80,0)'], [r.w * 0.55, 'rgb(105,0,0)']]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); r.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)))); g.stroke(); }
    for (const s of SITES) for (const q of [1, 0.8, 0.6]) { g.fillStyle = s.kind === 'camp' ? 'rgb(0,60,0)' : 'rgb(44,26,0)'; g.beginPath(); g.arc(X(s.x), X(s.z), s.r * 0.62 * q * k, 0, 7); g.fill(); }
    this.masks = {}; this.uniforms = { uRoads: { value: texture(all.c) }, uLocal: { value: null }, uCentre: { value: new THREE.Vector3(0, 0, 1) }, uCobble: { value: TEX.cobble() }, uDirt: { value: TEX.dirt() }, uSnow: { value: new THREE.Vector2(REGIONS.snow.x, REGIONS.snow.z) } };
    const mat = this.material = new THREE.MeshLambertMaterial({ map: TEX.grass(), color: tint });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vGround;\nvoid main() {\nvGround = position;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vGround; uniform sampler2D uRoads, uLocal, uCobble, uDirt; uniform vec3 uCentre; uniform vec2 uSnow;\nvoid main() {')
        .replace('#include <map_fragment>', `
        vec2 gp = vGround.xz, lp = (gp - uCentre.xy) / uCentre.z;
        vec3 mask = max(abs(lp.x), abs(lp.y)) < 0.495 ? texture2D(uLocal, lp + 0.5).rgb : texture2D(uRoads, gp / ${(H * 2).toFixed(1)} + 0.5).rgb;
        vec3 grassA = texture2D(map, gp / 5.0).rgb;
        float macro = texture2D(map, gp / 47.0).g;
        vec3 grassC = grassA * mix(vec3(0.62, 0.72, 0.52), vec3(1.28, 1.16, 0.95), smoothstep(0.16, 0.42, macro));
        vec3 cob = texture2D(uCobble, gp / 3.4).rgb, soil = texture2D(uDirt, gp / 4.0).rgb * 0.8;
        float n = (grassA.g - 0.28) * 1.6, steep = smoothstep(9.0, 20.0, vGround.y + n * 6.0), wet = smoothstep(-0.05, -0.5, vGround.y);
        float snow = smoothstep(150.0, 95.0, distance(gp, uSnow) + n * 40.0 + macro * 30.0); snow = max(snow, smoothstep(20.0, 30.0, vGround.y));
        vec3 col = mix(grassC, soil, max(smoothstep(0.3, 0.55, mask.g + n * 0.5), wet));
        col = mix(col, cob * 0.75, steep);
        col = mix(col, vec3(0.62, 0.71, 0.82) * (0.86 + n * 0.5 + macro * 0.3), snow * (1.0 - 0.55 * smoothstep(0.35, 0.7, mask.g + mask.r)));
        col = mix(col, cob * 1.05, smoothstep(0.42, 0.62, mask.r + (cob.r - 0.3) * 0.7));
        diffuseColor.rgb *= col * (1.0 - 0.55 * mask.b);`);
    };
    this.group = new THREE.Group(); this.group.position.set(this.ox, 0, this.oz); scene.add(this.group);
    const S = N / CHUNKS;
    for (let cj = 0; cj < CHUNKS; cj++) for (let ci = 0; ci < CHUNKS; ci++) {
      const geo = new THREE.PlaneGeometry(S * C, S * C, S, S).rotateX(-Math.PI / 2).translate((ci + 0.5) * S * C - H, 0, (cj + 0.5) * S * C - H), p = geo.attributes.position, n = geo.attributes.normal;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), dx = this.at(x - C, z) - this.at(x + C, z), dz = this.at(x, z - C) - this.at(x, z + C), l = Math.hypot(dx, 2 * C, dz); p.setY(i, this.at(x, z)); n.setXYZ(i, dx / l, (2 * C) / l, dz / l); }
      geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; this.group.add(m);
    }
    this.water();
  }

  /** Height at a map position, interpolated over the same triangles the GPU draws. */
  at(x, z) {
    const u = Math.min(N - 1e-4, Math.max(0, (x + H) / C)), v = Math.min(N - 1e-4, Math.max(0, (z + H) / C)), i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, w = N + 1, q = j * w + i, h = this.h;
    const a = h[q], d = h[q + 1], b = h[q + w], c = h[q + w + 1];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }

  /** Sharp local mask for a region (kept once painted). */
  focus(id, L, boxes) {
    if (this.current === id) return; this.current = id;
    const r = REGIONS[id], size = L.half * 2 + 8;
    if (!this.masks[id]) { const m = canvasMask(size, 512); paintRegion(m, L, boxes); this.masks[id] = texture(m.c); }
    this.uniforms.uLocal.value = this.masks[id]; this.uniforms.uCentre.value.set(r.x, r.z, size);
  }

  water() {
    const pos = [], P = RIVER.pts, w = RIVER.w * 0.62, side = (i) => { const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az); return [-(bz - az) / l * w, (bx - ax) / l * w]; };
    for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], s = side(i - 1), t = side(i), y = -0.32; const q = [[a[0] + s[0], y, a[1] + s[1]], [b[0] + t[0], y, b[1] + t[1]], [b[0] - t[0], y, b[1] - t[1]], [a[0] - s[0], y, a[1] - s[1]]]; for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); }
    const disc = (l) => { for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832, b = ((i + 1) / 36) * 6.2832; pos.push(l.x, -0.3, l.z, l.x + Math.sin(a) * l.r, -0.3, l.z + Math.cos(a) * l.r, l.x + Math.sin(b) * l.r, -0.3, l.z + Math.cos(b) * l.r); } };
    LAKES.forEach(disc);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.MeshLambertMaterial({ color: 0x4f8fa8, transparent: true, opacity: 0.86, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }), ice = LAKES.find((l) => l.ice);
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = windTime; s.uniforms.uIce = { value: new THREE.Vector3(ice.x, ice.z, ice.r + 1) };
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW; void main() { vW = position;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vW; uniform float uTime; uniform vec3 uIce; void main() {').replace('#include <color_fragment>', `
        float r1 = sin(vW.x * 0.9 + sin(vW.z * 0.6 + uTime * 0.7) * 1.7 + uTime), r2 = sin(vW.z * 1.3 - vW.x * 0.4 + sin(vW.x * 0.5) * 2.0 - uTime * 1.3), froz = step(distance(vW.xz, uIce.xy), uIce.z);
        float crack = smoothstep(0.93, 1.0, abs(sin(vW.x * 0.33 + sin(vW.z * 0.5) * 2.2))) + smoothstep(0.95, 1.0, abs(sin(vW.z * 0.41 + sin(vW.x * 0.37) * 1.9)));
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.8 + 0.25 * r1 * r2) + smoothstep(0.82, 1.0, r1 * r2) * 0.55, vec3(0.62, 0.82, 0.92) + crack * 0.3, froz); diffuseColor.a = mix(diffuseColor.a, 0.96, froz);`);
    };
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 1; this.group.add(mesh);
  }
}
