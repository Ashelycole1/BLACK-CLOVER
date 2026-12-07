// Geometry helpers for procedural skinned characters: vertex colours + height-band bone weights.
// All parts are authored in the bind pose (standing, arms down, facing +Z) at a 1.70 m reference height.
import * as THREE from 'three';

const _c = new THREE.Color();

/**
 * Ensure non-indexed, strip uv, and paint vertex colours (number or (x,y,z) => hex).
 * quads = true samples each consecutive triangle PAIR together (lathe/cylinder quads) so colour
 * borders follow the grid lines instead of zig-zagging.
 */
export function paint(geo, color, quads = false) {
  if (geo.index) geo = geo.toNonIndexed();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const pos = geo.attributes.position, n = pos.count, arr = new Float32Array(n * 3);
  let last = null;
  // colour per TRIANGLE (sampled at its centroid) so clothing edges stay crisp instead of bleeding
  const step = quads ? 6 : 3;
  for (let i = 0; i < n; i += step) {
    const end = Math.min(n, i + step);
    let hex = color;
    if (typeof color === 'function') {
      let cx = 0, cy = 0, cz = 0;
      for (let k = i; k < end; k++) { cx += pos.getX(k); cy += pos.getY(k); cz += pos.getZ(k); }
      const cnt = end - i;
      hex = color(cx / cnt, cy / cnt, cz / cnt);
    }
    if (hex !== last) { _c.setHex(hex); last = hex; }
    for (let k = i; k < end; k++) { arr[k * 3] = _c.r; arr[k * 3 + 1] = _c.g; arr[k * 3 + 2] = _c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/**
 * Bind every vertex to bones by height. chain = [[boneIndex, yTop], ...] ordered top to bottom:
 * a bone owns vertices from its yTop down to the next entry's yTop. Weights blend over +-band at each
 * boundary, so elbows, knees and the spine bend smoothly instead of cracking.
 */
export function skinByHeight(geo, chain, band = 0.035) {
  const pos = geo.attributes.position, n = pos.count;
  const idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i);
    let k = 0;
    while (k < chain.length - 1 && y < chain[k + 1][1]) k++;
    const bone = chain[k][0];
    idx[i * 4] = bone; w[i * 4] = 1;
    // blend with the bone below near the lower boundary
    if (k < chain.length - 1) {
      const b = chain[k + 1][1];
      const t = smooth(b + band, b - band, y); // 0 above, 1 below
      if (t > 0) { idx[i * 4 + 1] = chain[k + 1][0]; w[i * 4] = 1 - t; w[i * 4 + 1] = t; }
    }
    // blend with the bone above near the upper boundary
    if (k > 0) {
      const b = chain[k][1];
      const t = smooth(b - band, b + band, y); // 0 below, 1 above
      if (t > 0) { idx[i * 4 + 2] = chain[k - 1][0]; const s = w[i * 4] + w[i * 4 + 1]; w[i * 4] *= 1 - t; w[i * 4 + 1] *= 1 - t; w[i * 4 + 2] = t * s; }
    }
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4));
  return geo;
}

/** Rigidly bind a whole part to one bone. */
export const skinRigid = (geo, bone) => skinByHeight(geo, [[bone, Infinity]]);

/** Lathe a profile [[radius, y], ...] (bottom to top) around Y, then squash x/z. */
export function lathe(profile, segments, sx = 1, sz = 1) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  g.scale(sx, 1, sz);
  return g;
}

/** Tapered limb from yTop down to yBot at (x, z) with a slight muscle bulge. */
export function limb(x, z, yTop, yBot, rTop, rBot, bulge = 1.08, seg = 8) {
  const L = yTop - yBot, rMid = ((rTop + rBot) / 2) * bulge;
  // dense rings (every ~L/12) so per-triangle colours and skin weights have resolution
  const prof = [[rBot * 0.92, 0]];
  for (let i = 1; i <= 7; i++) { // 8 rings: enough for colour bands and elbow/knee bends
    const u = i / 8;
    const r = u < 0.62 ? rBot + (rMid - rBot) * Math.sin((u / 0.62) * Math.PI / 2) : rMid + (rTop - rMid) * ((u - 0.62) / 0.38);
    prof.push([r, L * u]);
  }
  prof.push([rTop * 0.9, L]);
  return lathe(prof, seg).translate(x, yBot, z);
}

/** Inverted-hull outline material that works with skinning (pushes along the bind-space normal). */
export function outlineMaterial(color = 0x15131b, width = 0.012) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uOutline = { value: width };
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'uniform float uOutline;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * uOutline;');
  };
  return m;
}

let gradient = null;
/** Shared 3-band toon ramp (ART_DIRECTION.md). */
export function toonGradient() {
  if (gradient) return gradient;
  gradient = new THREE.DataTexture(new Uint8Array([125, 125, 255, 255]), 4, 1, THREE.RedFormat); // 2 crisp anime bands
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

/** Cel material: toon ramp + vertex colours + a thin warm rim light (anime "edge glow"). */
export function celMaterial(opts = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), ...opts });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += vec3(1.0, 0.93, 0.82) * smoothstep(0.62, 0.7, rimF) * 0.28;
      #include <opaque_fragment>`);
  };
  return m;
}
