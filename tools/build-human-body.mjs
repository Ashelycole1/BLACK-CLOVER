// Converts the CC0 MakeHuman base mesh (tools/makehuman/source) into game/public/assets/human/human.{json,bin}.
//   node tools/build-human-body.mjs
// Steps: apply body shapes, lower the arms from the A-pose to the game's bind pose (arms down), curl the fingers,
// reduce 163 bones to the game's 17, and build a lighter index list for crowds.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url));
const { Vector3: V, Matrix4: M4, Quaternion: Q } = createRequire(path.join(here, '../game/package.json'))('three');

const SRC = path.join(here, 'makehuman/source'), OUT = path.join(here, '../game/public/assets/human');
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'foreArmL', 'handL', 'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8'), lines = (f) => read(f).split(/\r?\n/);

const base = [], groups = {}; let cur = null;
for (const l of lines('base.obj')) {
  const t = l.trim().split(/\s+/);
  if (t[0] === 'v') base.push(+t[1], +t[2], +t[3]);
  else if (t[0] === 'g') groups[(cur = t[1])] = [];
  else if (t[0] === 'f') groups[cur].push(t.slice(1).map((x) => parseInt(x, 10) - 1));
}
const quads = groups.body; let N = 0; for (const q of quads) for (const i of q) N = Math.max(N, i + 1);
const withTargets = (from, ...files) => {
  const v = Float64Array.from(from);
  for (const f of files) for (const l of lines(`${f}.target`)) { if (!l || l[0] === '#') continue; const [i, x, y, z] = l.trim().split(/\s+/).map(Number); v[i * 3] += x; v[i * 3 + 1] += y; v[i * 3 + 2] += z; }
  return v;
};

const skel = JSON.parse(read('default.mhskel')), raw = JSON.parse(read('default_weights.mhw')).weights, names = Object.keys(raw);
const infl = Array.from({ length: N }, () => []); // [bone name index, weight]
names.forEach((n, j) => { for (const [i, w] of raw[n]) if (i < N) infl[i].push([j, w]); });
for (const l of infl) { const s = l.reduce((a, b) => a + b[1], 0) || 1; for (const e of l) e[1] /= s; }
const gameBone = (n) => {
  const s = /\.[LR]$/.test(n) ? n.slice(-1) : '';
  for (const [pre, to] of [['upperarm', 'upperArm'], ['lowerarm', 'foreArm'], ['wrist', 'hand'], ['metacarpal', 'hand'], ['finger', 'hand'], ['upperleg', 'thigh'], ['lowerleg', 'shin'], ['foot', 'foot'], ['toe', 'foot']]) if (n.startsWith(pre)) return to + s;
  if (/^(root|pelvis|spine05)/.test(n)) return 'hips';
  if (/^spine0[34]/.test(n)) return 'spine';
  if (/^(spine|breast|clavicle|shoulder)/.test(n)) return 'chest';
  return n.startsWith('neck') ? 'neck' : 'head';
};
const G = names.map((n) => BONES.indexOf(gameBone(n))), W = new Float64Array(N * 17);
infl.forEach((l, i) => { for (const [j, w] of l) W[i * 17 + G[j]] += w; });
const neigh = Array.from({ length: N }, () => new Set());
for (const q of quads) q.forEach((a, k) => { const b = q[(k + 1) % q.length]; neigh[a].add(b); neigh[b].add(a); });

const CURL = { relaxed: [[0.22, 0.4, 0.25], [0.1, 0.2, 0.2]], fist: [[1.25, 1.5, 0.95], [0.35, 0.55, 0.5]] };
/** Pose the shape: returns body vertices (metres, feet at 0, 1.76 tall) and joint positions. curl = hand pose per side. */
function bake(v, curl) {
  const mean = (ids) => { const o = new V(); for (const i of ids) o.add(new V(v[i * 3], v[i * 3 + 1], v[i * 3 + 2])); return o.divideScalar(ids.length); };
  const J = (b, end = 'head') => mean(skel.joints[skel.bones[b][end]]);
  const about = (q, from, to) => new M4().makeTranslation(to).multiply(new M4().makeRotationFromQuaternion(q)).multiply(new M4().makeTranslation(from.clone().negate()));
  const T = names.map(() => new M4()), set = (n, m) => { const j = names.indexOf(n); if (j >= 0) T[j] = m; }, joints = {};
  for (const [s, sg] of [['L', 1], ['R', -1]]) {
    const S = J(`upperarm01.${s}`), E = J(`lowerarm01.${s}`), H = J(`wrist.${s}`), down = new V(0, -1, 0);
    const up = about(new Q().setFromUnitVectors(E.clone().sub(S).normalize(), down), S, S), E2 = E.clone().applyMatrix4(up);
    const fo = about(new Q().setFromUnitVectors(H.clone().sub(E).normalize(), down), E, E2);
    Object.assign(joints, { [`upperArm${s}`]: S, [`foreArm${s}`]: E2, [`hand${s}`]: H.clone().applyMatrix4(fo) });
    names.forEach((n, j) => { if (n.endsWith(`.${s}`)) { const g = BONES[G[j]]; if (g.startsWith('upperArm')) T[j] = up; else if (/^(foreArm|hand)/.test(g)) T[j] = fo; } });
    const palm = new V(-sg, 0, 0), [fingers, thumb] = CURL[curl[s]];
    for (let f = 1; f <= 5; f++) {
      let m = fo.clone();
      for (let k = 1; k <= 3; k++) {
        const n = `finger${f}-${k}.${s}`, h = J(n).applyMatrix4(m), d = J(n, 'tail').applyMatrix4(m).sub(h).normalize(), a = (f === 1 ? thumb : fingers)[k - 1] * (f > 1 ? 1 + 0.12 * (f - 2) : 1);
        m = about(new Q().setFromAxisAngle(d.cross(palm).normalize(), a), h, h).multiply(m); set(n, m);
      }
    }
  }
  for (const [s, sg] of [['L', 1], ['R', -1]]) { // bring the feet under the hips
    const H = J(`upperleg01.${s}`), A = J(`foot.${s}`), to = new V(sg * Math.abs(H.x) * 1.12, A.y, A.z), m = about(new Q().setFromUnitVectors(A.clone().sub(H).normalize(), to.clone().sub(H).normalize()), H, H), A2 = A.clone().applyMatrix4(m), f = new M4().makeTranslation(A2.clone().sub(A));
    names.forEach((n, j) => { if (n.endsWith(`.${s}`)) { const g = BONES[G[j]]; if (/^(thigh|shin)/.test(g)) T[j] = m; else if (g.startsWith('foot')) T[j] = f; } });
    Object.assign(joints, { [`thigh${s}`]: H, [`shin${s}`]: J(`lowerleg01.${s}`).applyMatrix4(m), [`foot${s}`]: A2 });
  }
  const out = new Float64Array(N * 3), p = new V(), o = new V();
  for (let i = 0; i < N; i++) { o.set(0, 0, 0); for (const [j, w] of infl[i]) o.addScaledVector(p.set(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]).applyMatrix4(T[j]), w); o.toArray(out, i * 3); }
  for (let it = 0; it < 4; it++) { // relax the armpit after lowering the arm
    const old = out.slice();
    for (let i = 0; i < N; i++) { const a = W[i * 17 + 5] + W[i * 17 + 8]; if (a < 0.04 || a > 0.96) continue; for (let c = 0; c < 3; c++) { let s = 0; for (const k of neigh[i]) s += old[k * 3 + c]; out[i * 3 + c] = 0.5 * old[i * 3 + c] + (0.5 * s) / neigh[i].size; } }
  }
  Object.assign(joints, { spine: J('spine04'), chest: J('spine02'), neck: J('neck01'), head: J('head'), jaw: J('jaw', 'tail'), mouth: J('oris01').add(J('oris05')).multiplyScalar(0.5) });
  for (const s of 'LR') {
    const lo = new V(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const q of groups[`helper-${s.toLowerCase()}-eye`]) for (const i of q) { p.set(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); lo.min(p); hi.max(p); }
    joints[`eye${s}`] = lo.clone().add(hi).multiplyScalar(0.5); joints[`eyeSize${s}`] = hi.sub(lo).multiplyScalar(0.5);
  }
  joints.hips = new V(0, (joints.thighL.y + joints.spine.y) / 2, joints.spine.z);
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < N; i++) { y0 = Math.min(y0, out[i * 3 + 1]); y1 = Math.max(y1, out[i * 3 + 1]); }
  const k = 1.76 / (y1 - y0); for (let i = 0; i < N * 3; i++) out[i] = (out[i] - (i % 3 === 1 ? y0 : 0)) * k;
  for (const g in joints) { const j = joints[g]; if (!g.startsWith('eyeSize')) j.y -= y0; joints[g] = j.multiplyScalar(k).toArray().map((x) => +x.toFixed(5)); }
  return [out, joints];
}

/** Quadric half-edge collapse: it only removes vertices, so every body shape and weight stays valid. */
function simplify(P, faces, goal) {
  const F = faces.map((f) => f.slice()), at = Array.from({ length: N }, () => new Set()), K = new Float64Array(N * 10), ver = new Int32Array(N), alive = F.map(() => true); let count = F.length;
  const cross = (a, b, c) => { const o = [a * 3, b * 3, c * 3], u = [0, 1, 2].map((k) => P[o[1] + k] - P[o[0] + k]), w = [0, 1, 2].map((k) => P[o[2] + k] - P[o[0] + k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  F.forEach((f, i) => { const n = cross(...f), L = Math.hypot(...n); for (const a of f) at[a].add(i); if (L < 1e-12) return; const [x, y, z] = n.map((q) => q / L), d = -(x * P[f[0] * 3] + y * P[f[0] * 3 + 1] + z * P[f[0] * 3 + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (const a of f) for (let k = 0; k < 10; k++) K[a * 10 + k] += q[k] * L; });
  const cost = (u, v) => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], q = (k) => K[u * 10 + k] + K[v * 10 + k];
    const e = q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9), l = (P[u * 3] - x) ** 2 + (P[u * 3 + 1] - y) ** 2 + (P[u * 3 + 2] - z) ** 2;
    return (Math.max(0, e) + 1e-8 * l) * (1 + 6 * W[u * 17 + 4] + W[u * 17 + 7] + W[u * 17 + 10]); };
  const heap = [], less = (a, b) => a[0] < b[0];
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], heap[i])) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return t; };
  const ring = (u) => { const r = new Set(); for (const i of at[u]) for (const a of F[i]) if (a !== u) r.add(a); return r; };
  const queue = (u) => { let b = null; for (const v of ring(u)) { const c = cost(u, v); if (!b || c < b[0]) b = [c, u, v, ver[u]]; } if (b) push(b); };
  for (let u = 0; u < N; u++) queue(u);
  while (count > goal && heap.length) {
    const [, u, v, k] = pop(); if (k !== ver[u] || !at[u].size) continue;
    ver[u]++;
    const rv = ring(v); let shared = 0; for (const a of ring(u)) if (rv.has(a)) shared++;
    if (shared > 2) continue;
    let bad = false;
    for (const i of at[u]) { const f = F[i]; if (f.includes(v)) continue; const a = cross(...f), b = cross(...f.map((x) => (x === u ? v : x))); if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.2 * Math.hypot(...a) * Math.hypot(...b)) { bad = true; break; } }
    if (bad) continue;
    for (const i of [...at[u]]) { const f = F[i]; if (f.includes(v)) { alive[i] = false; count--; for (const a of f) at[a].delete(i); } else { F[i] = f.map((x) => (x === u ? v : x)); at[v].add(i); } }
    at[u].clear(); for (let q = 0; q < 10; q++) K[v * 10 + q] += K[u * 10 + q];
    for (const a of [v, ...ring(v)]) { ver[a]++; queue(a); }
  }
  return F.filter((_, i) => alive[i]);
}

const hands = { L: 'relaxed', R: 'relaxed' }, grip = { L: 'relaxed', R: 'fist' }, arrays = {}, meta = { bodies: {} };
const male = withTargets(base, 'caucasian-male-young'), female = withTargets(base, 'caucasian-female-young');
const add = (n, v, h = hands) => { [arrays[n], meta.bodies[n]] = bake(v, h); };
add('male', male); add('female', female); add('boy', withTargets(base, 'caucasian-male-child')); add('girl', withTargets(base, 'caucasian-female-child'));
for (const [sex, v] of [['male', male], ['female', female]]) for (const m of ['max', 'min']) add(`${sex}_${m}`, withTargets(v, `universal-${sex}-young-${m}muscle-averageweight`));
add('male_grip', male, grip); add('female_grip', female, grip);

const tris = quads.flatMap((q) => [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]);
const hero = simplify(arrays.male, tris, 15000), crowd = simplify(arrays.male, hero, 4600);
const remap = new Int32Array(N).fill(-1), used = []; for (const f of hero) for (const i of f) if (remap[i] < 0) { remap[i] = used.length; used.push(i); }
const blobs = []; let off = 0;
const put = (name, type, a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; meta[name] = { offset: off, count: a.length, type }; blobs.push(b, Buffer.alloc(pad)); off += b.length + pad; };
for (const n in arrays) put(n, 'i16', Int16Array.from(used.flatMap((i) => [0, 1, 2].map((c) => Math.round(arrays[n][i * 3 + c] * 16000)))));
const bi = [], bw = [];
for (const i of used) { const l = [...W.subarray(i * 17, i * 17 + 17)].map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = l.reduce((a, b) => a + b[0], 0); for (const [w, b] of l) { bi.push(b); bw.push(Math.round((w / s) * 255)); } }
put('boneIndex', 'u8', Uint8Array.from(bi)); put('boneWeight', 'u8', Uint8Array.from(bw));
put('hero', 'u16', Uint16Array.from(hero.flat().map((i) => remap[i]))); put('crowd', 'u16', Uint16Array.from(crowd.flat().map((i) => remap[i])));
Object.assign(meta, { vertices: used.length, scale: 16000, bones: BONES, source: 'MakeHuman base mesh hm08, CC0 1.0' });
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'human.bin'), Buffer.concat(blobs)); fs.writeFileSync(path.join(OUT, 'human.json'), JSON.stringify(meta));
console.log(`vertices ${used.length}, hero ${hero.length} tris, crowd ${crowd.length} tris, ${(off / 1024).toFixed(0)} KB`);
for (const b of ['male', 'female', 'boy']) console.log(b, JSON.stringify(meta.bodies[b]));
