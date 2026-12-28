// Weapons (own designs from the written descriptions). Origin = grip centre; blade along +Y.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './skinning.js';
import { loadProp } from './propModels.js';
import { windTime } from '../world/ambience.js';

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

/**
 * Rivenward: our own greatsword. Two unequal tines of blue steel run beside an open channel, held by bronze clasps;
 * a vein of light hangs in the gap. Hooked heel, one-sided crescent guard, ring pommel.
 */
function rivenward() {
  const bevel = (pts, t, hole) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); if (hole) s.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
    return new THREE.ExtrudeGeometry(s, { depth: t * 0.3, bevelEnabled: true, bevelThickness: t * 0.35, bevelSize: 0.016, bevelOffset: -0.016, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -t * 0.15);
  };
  const long = bevel([[0.014, 0.2], [0.075, 0.2], [0.135, 0.3], [0.105, 0.42], [0.118, 0.9], [0.125, 1.3], [0.1, 1.52], [0.03, 1.74], [0.018, 1.5]], 0.05); // cutting tine with the hooked heel
  const short = bevel([[-0.014, 0.2], [-0.018, 1.36], [-0.05, 1.47], [-0.088, 1.28], [-0.076, 0.7], [-0.1, 0.52], [-0.066, 0.4], [-0.07, 0.2]], 0.044);
  const parts = [paint(long, 0x9fb0c2), paint(short, 0x596a7e)], bronze = 0xb07a3c;
  for (const y of [0.34, 0.72, 1.1]) parts.push(paint(new THREE.BoxGeometry(0.17, 0.035, 0.064).rotateZ(0.14).translate(0.012, y, 0), bronze));
  parts.push(paint(new THREE.TorusGeometry(0.15, 0.021, 7, 18, Math.PI * 1.05).scale(1, 0.72, 1).rotateZ(-0.62).translate(0.03, 0.2, 0), bronze)); // crescent guard, longer on the edge side
  parts.push(paint(new THREE.CylinderGeometry(0.052, 0.036, 0.09, 8).translate(0, 0.155, 0), bronze));
  parts.push(paint(new THREE.CylinderGeometry(0.021, 0.024, 0.34, 9).translate(0, -0.05, 0), 0x3b2620));
  for (let i = 0; i < 7; i++) parts.push(paint(new THREE.TorusGeometry(0.0245, 0.0055, 4, 10).rotateX(Math.PI / 2 + 0.35).translate(0, -0.19 + i * 0.046, 0), 0x6e4a33));
  parts.push(paint(new THREE.TorusGeometry(0.042, 0.012, 6, 16).translate(0, -0.265, 0), bronze));
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}
const veinMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: windTime, uHeat: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime, uHeat; varying vec3 vP;
    void main() { float w = 0.5 + 0.5 * sin(vP.y * 16.0 - uTime * 5.0 + sin(vP.y * 7.0 + uTime * 2.0) * 2.0); float e = 1.0 - smoothstep(0.35, 1.0, abs(vP.x) / 0.026);
      vec3 c = mix(vec3(0.72, 0.95, 0.22), vec3(1.0, 0.36, 0.3), uHeat); gl_FragColor = vec4(mix(c, vec3(1.0), w * 0.6), e * (0.45 + 0.55 * w)); }` });
/** 0 = calm lime vein, 1 = transformed ember. */
export const heatVein = (v) => { veinMat.uniforms.uHeat.value = v; };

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

const BUILDERS = { rivenward, demonSlayer, demonDweller, chain };

export function buildWeapon(id) {
  const geo = BUILDERS[id]();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: id === 'rivenward' ? 0.3 : 0.42, metalness: id === 'rivenward' ? 0.55 : 0.35 }));
  mesh.name = 'weapon'; mesh.userData = { base: 0.4, tip: id === 'rivenward' ? 1.7 : 1.4 };
  if (id === 'rivenward') { const v = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 1.18, 1, 1).translate(0, 0.79, 0), veinMat); v.renderOrder = 3; mesh.add(v); }
  mesh.castShadow = true;
  // swap in the Forma model when it has loaded (same origin + orientation: grip at 0, blade along +Y)
  if (FORMA[id]) loadProp(FORMA[id]).then((m) => { if (m) { mesh.material.visible = false; mesh.add(m); } });
  return mesh;
}
