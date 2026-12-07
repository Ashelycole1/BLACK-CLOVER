// Weapons (own designs from the written descriptions). Origin = grip centre; blade along +Y.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, toonGradient } from './skinning.js';
import { loadProp } from './propModels.js';

const FORMA = { demonSlayer: 'demon_slayer' }; // weapons with a Forma-built model (tools/forma/)

function extrude(points, depth) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  return g.translate(0, 0, -depth / 2);
}

/** Demon-Slayer Sword: a huge, broad, battered greatsword with a chipped, squared-off tip. */
function demonSlayer() {
  const w = 0.13, L = 1.42;
  const blade = extrude([[-w, 0.12], [w, 0.12], [w, L - 0.12], [w - 0.05, L - 0.04], [w - 0.03, L], [-w + 0.06, L],
    [-w + 0.04, L - 0.09], [-w, L - 0.16]], 0.04);
  const fuller = new THREE.BoxGeometry(0.035, L - 0.4, 0.045).translate(-0.02, L / 2 + 0.04, 0);
  const edge = new THREE.BoxGeometry(0.018, L - 0.3, 0.046).translate(w - 0.012, L / 2, 0);
  const guard = new THREE.BoxGeometry(0.34, 0.07, 0.08).translate(0, 0.1, 0);
  const grip = new THREE.CylinderGeometry(0.026, 0.028, 0.24, 7).translate(0, -0.03, 0);
  const pommel = new THREE.SphereGeometry(0.04, 7, 5).translate(0, -0.17, 0);
  return mergeGeometries([
    paint(blade, 0x2a2b31), paint(fuller, 0x17171b), paint(edge, 0x7d8088),
    paint(guard, 0x3a3328), paint(grip, 0x6b4a2e), paint(pommel, 0x3a3328),
  ]);
}

/** Demon-Dweller Sword: slimmer, longer straight blade with a wrapped hilt (unlocked Ch 4). */
function demonDweller() {
  const blade = extrude([[-0.05, 0.1], [0.05, 0.1], [0.05, 1.35], [0, 1.48], [-0.05, 1.35]], 0.025);
  const guard = new THREE.BoxGeometry(0.2, 0.05, 0.06).translate(0, 0.08, 0);
  const grip = new THREE.CylinderGeometry(0.022, 0.024, 0.26, 7).translate(0, -0.05, 0);
  return mergeGeometries([paint(blade, 0x1e2026), paint(guard, 0x2d2d2d), paint(grip, 0xd9d2c3)]);
}

/** Revchi's chain coil (held loosely in the hand). */
function chain() {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const l = new THREE.TorusGeometry(0.035, 0.009, 4, 8);
    if (i % 2) l.rotateY(Math.PI / 2);
    parts.push(paint(l.translate(0, -i * 0.055, 0), 0x9aa3ad));
  }
  return mergeGeometries(parts);
}

const BUILDERS = { demonSlayer, demonDweller, chain };

export function buildWeapon(id) {
  const geo = BUILDERS[id]();
  const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
  mesh.castShadow = true;
  // swap in the Forma model when it has loaded (same origin + orientation: grip at 0, blade along +Y)
  if (FORMA[id]) loadProp(FORMA[id]).then((m) => { if (m) { mesh.material.visible = false; mesh.add(m); } });
  return mesh;
}
