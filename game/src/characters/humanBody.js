// Real human anatomy: loads the CC0 MakeHuman body (public/assets/human, built by tools/build-human-body.mjs) and offers the
// mesh operations used to dress it: blend a build, cut along a line, and lift cloth off the skin.
import * as THREE from 'three';

const url = `${import.meta.env.BASE_URL}assets/human/human`;
const [meta, bin] = await Promise.all([fetch(`${url}.json`).then((r) => r.json()), fetch(`${url}.bin`).then((r) => r.arrayBuffer())]);
const TYPES = { i16: Int16Array, u8: Uint8Array, u16: Uint16Array };
const view = (n) => new TYPES[meta[n].type](bin, meta[n].offset, meta[n].count);
export const NB = meta.bones.length;

/** Body for a looks spec: { P: positions, W: dense bone weights, T: triangles, J: joints }. lod = 'hero' | 'crowd'. */
export function humanBody(L, lod) {
  const m = L.build?.muscle ?? 1, fem = !!L.face?.lashes, kid = L.height < 1.3, kind = kid ? (fem ? 'girl' : 'boy') : fem ? 'female' : 'male';
  const base = view(kind), n = meta.vertices, P = new Float32Array(n * 3), J = {}, t = kid ? 0 : Math.max(-1, Math.min(1, (m - 1) / 0.28));
  const mk = `${kind}_${t > 0 ? 'max' : 'min'}`, mus = t ? view(mk) : null, k = Math.abs(t), grip = L.weapon ? [view(kid ? 'male' : kind), view(`${kid ? 'male' : kind}_grip`)] : null;
  for (let i = 0; i < n * 3; i++) P[i] = (base[i] + (mus ? (mus[i] - base[i]) * k : 0) + (grip ? grip[1][i] - grip[0][i] : 0)) / meta.scale;
  for (const j in meta.bodies[kind]) J[j] = new THREE.Vector3(...meta.bodies[kind][j]).lerp(new THREE.Vector3(...(meta.bodies[mk]?.[j] ?? meta.bodies[kind][j])), k);
  const W = new Float32Array(n * NB), bi = view('boneIndex'), bw = view('boneWeight');
  for (let i = 0; i < n * 4; i++) W[(i >> 2) * NB + bi[i]] += bw[i] / 255;
  // compact to the vertices this LOD uses
  const src = view(lod), map = new Int32Array(n).fill(-1), T = [], p = [], w = [];
  for (const i of src) { if (map[i] < 0) { map[i] = p.length / 3; p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); for (let b = 0; b < NB; b++) w.push(W[i * NB + b]); } T.push(map[i]); }
  const M = { P: p, W: w, T, J };
  M.N = normals(M);
  return M;
}

/** Smooth vertex normals. */
export function normals({ P, T }) {
  const N = new Array(P.length).fill(0);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; }
  }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}

/** Vertex info handed to cut/classify functions; arm, leg, head = how much of the vertex belongs to that limb. */
export function info(M, i, o = {}) {
  const w = i * NB, W = M.W;
  o.x = M.P[i * 3]; o.y = M.P[i * 3 + 1]; o.z = M.P[i * 3 + 2];
  o.arm = W[w + 5] + W[w + 6] + W[w + 7] + W[w + 8] + W[w + 9] + W[w + 10]; o.leg = W[w + 11] + W[w + 12] + W[w + 13] + W[w + 14] + W[w + 15] + W[w + 16]; o.head = W[w + 3] + W[w + 4];
  return o;
}

/** Split triangles along f = 0 so garment edges are clean lines. Only triangles whose corners all pass `where` are cut. */
export function cut(M, f, where = () => true) {
  const n = M.P.length / 3, val = new Float32Array(n), ok = new Uint8Array(n), o = {}, mids = new Map(), out = [];
  for (let i = 0; i < n; i++) { info(M, i, o); val[i] = f(o) || 1e-9; ok[i] = where(o) ? 1 : 0; }
  const mid = (a, b) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (mids.has(key)) return mids.get(key);
    const t = val[a] / (val[a] - val[b]), id = M.P.length / 3;
    for (let k = 0; k < 3; k++) { M.P.push(M.P[a * 3 + k] + (M.P[b * 3 + k] - M.P[a * 3 + k]) * t); M.N.push(M.N[a * 3 + k] + (M.N[b * 3 + k] - M.N[a * 3 + k]) * t); }
    for (let k = 0; k < NB; k++) M.W.push(M.W[a * NB + k] + (M.W[b * NB + k] - M.W[a * NB + k]) * t);
    mids.set(key, id); return id;
  };
  for (let t = 0; t < M.T.length; t += 3) {
    let tri = [M.T[t], M.T[t + 1], M.T[t + 2]];
    const s = tri.map((i) => val[i] > 0);
    if (!(ok[tri[0]] && ok[tri[1]] && ok[tri[2]]) || (s[0] === s[1] && s[1] === s[2])) { out.push(...tri); continue; }
    const k = s[0] === s[1] ? 2 : s[1] === s[2] ? 0 : 1; tri = [tri[k], tri[(k + 1) % 3], tri[(k + 2) % 3]]; // lone corner first
    const ab = mid(tri[0], tri[1]), ac = mid(tri[0], tri[2]);
    out.push(tri[0], ab, ac, ab, tri[1], tri[2], ab, tri[2], ac);
  }
  M.T = out;
}

/** Copy the triangles accepted by keep(centroid info, average normal z) into their own mesh. */
export function extract(M, keep) {
  const map = new Map(), R = { P: [], N: [], W: [], T: [], J: M.J }, a = {}, b = {}, c = {}, o = {};
  for (let t = 0; t < M.T.length; t += 3) {
    const q = [M.T[t], M.T[t + 1], M.T[t + 2]]; info(M, q[0], a); info(M, q[1], b); info(M, q[2], c);
    for (const k in a) o[k] = (a[k] + b[k] + c[k]) / 3;
    o.nz = (M.N[q[0] * 3 + 2] + M.N[q[1] * 3 + 2] + M.N[q[2] * 3 + 2]) / 3;
    if (!keep(o)) continue;
    for (const i of q) {
      if (!map.has(i)) { map.set(i, R.P.length / 3); for (let k = 0; k < 3; k++) { R.P.push(M.P[i * 3 + k]); R.N.push(M.N[i * 3 + k]); } for (let k = 0; k < NB; k++) R.W.push(M.W[i * NB + k]); }
      R.T.push(map.get(i));
    }
  }
  return R;
}

/** Turn a skin patch into a garment: relax the anatomy, then lift it by ease (number or fn(info)); edges stay close to the body. */
export function drape(M, ease, relax, edge = 0.35, folds = 0) {
  const n = M.P.length / 3, nb = Array.from({ length: n }, () => new Set()), count = new Map();
  for (let t = 0; t < M.T.length; t += 3) for (let k = 0; k < 3; k++) { const a = M.T[t + k], b = M.T[t + (k + 1) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a; nb[a].add(b); nb[b].add(a); count.set(key, (count.get(key) || 0) + 1); }
  const rim = new Uint8Array(n); for (const [key, c] of count) if (c === 1) { rim[Math.floor(key / 1e6)] = 1; rim[key % 1e6] = 1; }
  for (let it = 0; it < relax; it++) {
    const old = M.P.slice();
    for (let i = 0; i < n; i++) { if (rim[i] || !nb[i].size) continue; for (let k = 0; k < 3; k++) { let s = 0; for (const j of nb[i]) s += old[j * 3 + k]; M.P[i * 3 + k] = old[i * 3 + k] * 0.4 + (s / nb[i].size) * 0.6; } }
  }
  const o = {};
  for (let i = 0; i < n; i++) {
    info(M, i, o);
    let e = (typeof ease === 'function' ? ease(o) : ease) * (rim[i] ? edge : 1);
    if (folds && !rim[i]) e += folds * (Math.sin(o.x * 31 + o.y * 47 + Math.sin(o.z * 38 + o.y * 13) * 1.7) * 0.6 + Math.sin(o.y * 83 - o.x * 52 + o.z * 41) * 0.4);
    for (let k = 0; k < 3; k++) M.P[i * 3 + k] += M.N[i * 3 + k] * e;
  }
  M.N = normals(M);
  return M;
}

/** To a BufferGeometry with the attributes bodyMaterial expects. colour = number or fn(info). */
export function toGeometry(M, colour, surface) {
  const n = M.P.length / 3, col = new Float32Array(n * 3), idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4), c = new THREE.Color(), o = {};
  for (let i = 0; i < n; i++) {
    c.setHex(typeof colour === 'function' ? colour(info(M, i, o)) : colour).toArray(col, i * 3);
    const top = []; for (let b = 0; b < NB; b++) if (M.W[i * NB + b] > 0.004) top.push([M.W[i * NB + b], b]);
    top.sort((a, b) => b[0] - a[0]); top.length = Math.min(4, top.length); const s = top.reduce((a, b) => a + b[0], 0);
    top.forEach(([w, b], k) => { idx[i * 4 + k] = b; wt[i * 4 + k] = w / s; });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(M.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('surface', new THREE.BufferAttribute(new Float32Array(n).fill(surface), 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4));
  g.setIndex(M.T);
  return g.toNonIndexed();
}
