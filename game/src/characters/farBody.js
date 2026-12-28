// Light body for people seen from a distance: nearby vertices are merged on a small grid and collapsed triangles dropped.
// Colours stay per corner; position, normal and skinning come from one representative vertex per cell, so seams stay closed.
import * as THREE from 'three';

const CELL = 0.052, cache = new WeakMap();

export function farGeometry(geo) {
  if (cache.has(geo)) return cache.get(geo);
  const A = geo.attributes, n = A.position.count, rep = new Uint32Array(n), cells = new Map(), keep = [];
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(A.position.getX(i) / CELL)},${Math.round(A.position.getY(i) / CELL)},${Math.round(A.position.getZ(i) / CELL)}`;
    if (!cells.has(key)) cells.set(key, i); rep[i] = cells.get(key);
  }
  for (let i = 0; i < n; i += 3) if (rep[i] !== rep[i + 1] && rep[i + 1] !== rep[i + 2] && rep[i] !== rep[i + 2]) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const name in A) {
    const a = A[name], s = a.itemSize, own = name === 'color' || name === 'surface', d = new a.array.constructor(keep.length * s);
    keep.forEach((i, k) => { const from = own ? i : rep[i]; for (let c = 0; c < s; c++) d[k * s + c] = a.array[from * s + c]; });
    out.setAttribute(name, new THREE.BufferAttribute(d, s, a.normalized));
  }
  out.boundingSphere = geo.boundingSphere; cache.set(geo, out);
  return out;
}

/** Swap a character between full and light bodies. `d` = distance from the camera's subject; the gap avoids flicker. */
export function bodyDetail(h, d) {
  const far = d > (h.far ? 7.5 : 9); if (far === !!h.far || !h.mesh?.isSkinnedMesh || !h.mesh.geometry.attributes.surface) return;
  h.far = far; h.near ??= h.mesh.geometry; h.mesh.geometry = far ? farGeometry(h.near) : h.near;
}
