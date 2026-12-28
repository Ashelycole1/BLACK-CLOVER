// Geometry helpers for procedural skinned characters: vertex colours + height-band bone weights.
// All parts are authored in the bind pose (standing, arms down, facing +Z) at a 1.70 m reference height.
import * as THREE from 'three';

const _c = new THREE.Color();

/**
 * Ensure non-indexed, strip uv, and paint vertex colours (number or (x,y,z) => hex).
 * quads = true samples each consecutive triangle PAIR together (lathe/cylinder quads) so colour
 * borders follow the grid lines instead of zig-zagging.
 */
export function paint(geo, color, quads = false, surfaceOf = null) {
  if (geo.index) geo = geo.toNonIndexed();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const pos = geo.attributes.position, n = pos.count, arr = new Float32Array(n * 3), surf = surfaceOf && new Float32Array(n);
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
    if (surf) surf.fill(surfaceOf(hex), i, end);
    for (let k = i; k < end; k++) { arr[k * 3] = _c.r; arr[k * 3 + 1] = _c.g; arr[k * 3 + 2] = _c.b; }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (surf) geo.setAttribute('surface', new THREE.BufferAttribute(surf, 1));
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

/** Surface kinds stored per vertex in the `surface` attribute. */
export const SURFACE = Object.freeze({ cloth: 0, skin: 1, hair: 2, leather: 3 });

/**
 * One material for the whole body. The `surface` attribute picks how each part reacts to light: woven cloth with folds,
 * skin with a warm edge glow and fine pores, combed hair with a sheen, worn leather. All detail is procedural (no textures).
 */
export function bodyMaterial(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, ...opts });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float surface; varying float vSurf; varying vec3 vBind;\nvoid main() {\nvSurf = surface; vBind = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vSurf; varying vec3 vBind;
      float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float ns(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        vec3 bp = vBind + 7.0;
        bool isSkin = vSurf > 0.5 && vSurf < 1.5, isHair = vSurf > 1.5 && vSurf < 2.5, isLeather = vSurf > 2.5;
        float near = clamp(1.6 - length(vViewPosition) * 0.2, 0.0, 1.0), bumpH, tone;
        if (isSkin) { tone = ns(bp * 38.0); bumpH = (ns(bp * 420.0) * 0.00035) * near; }
        else if (isHair) { float a = atan(vBind.x, vBind.z + 0.02); float u = vSurf - 2.0; vec3 along = abs(u) < 0.0005 ? vec3(a * 26.0, bp.y * 9.0, 1.0) : vec3(u * 11.0, bp.y * 3.0, bp.x * 4.0); tone = ns(along) * 0.6 + ns(along * vec3(2.7, 1.5, 1.5)) * 0.4; bumpH = tone * 0.0022 * near; }
        else if (isLeather) { tone = ns(bp * vec3(30.0, 22.0, 30.0)); bumpH = tone * 0.0018 + ns(bp * 160.0) * 0.0006 * near; }
        else { float f = ns(bp * vec3(13.0, 7.0, 13.0) + ns(bp * 6.0) * 2.0); tone = f; bumpH = f * 0.012 + ns(bp * 260.0) * 0.0004 * near; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (isSkin) diffuseColor.rgb *= mix(vec3(0.95, 0.9, 0.88), vec3(1.04, 1.0, 0.98), tone);
        else if (isHair) diffuseColor.rgb *= 0.62 + tone * 0.75;
        else diffuseColor.rgb *= 0.8 + tone * 0.34;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = isSkin ? 0.55 : isHair ? 0.42 : isLeather ? 0.5 + tone * 0.2 : 0.93;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          vec3 grad = sign(det) * (dFdx(bumpH) * r1 + dFdy(bumpH) * r2); normal = normalize(abs(det) * normal - grad); }`)
      .replace('#include <opaque_fragment>', `
        float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
        if (isSkin) outgoingLight += diffuseColor.rgb * vec3(0.55, 0.2, 0.13) * (0.05 + edge); // light scattering under the skin
        else outgoingLight += diffuseColor.rgb * edge * 0.55; // fuzz on cloth, sheen on hair
        #include <opaque_fragment>`);
  };
  return m;
}
