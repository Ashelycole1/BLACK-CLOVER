// Humanoid skeleton definition (reference height 1.70 m, bind pose: standing, arms down, facing +Z).
// Rotation conventions used by the animator: for limbs hanging down, rotation.x < 0 swings FORWARD;
// shin rotation.x > 0 bends the knee; forearm rotation.x < 0 bends the elbow.
import * as THREE from 'three';

// [name, parent, local x, y, z]
export const BONES = [
  ['hips', null, 0, 0.95, 0],
  ['spine', 'hips', 0, 0.12, 0],
  ['chest', 'spine', 0, 0.17, 0],
  ['neck', 'chest', 0, 0.2, 0],
  ['head', 'neck', 0, 0.08, 0],
  ['upperArmL', 'chest', 0.2, 0.15, 0],
  ['foreArmL', 'upperArmL', 0, -0.29, 0],
  ['handL', 'foreArmL', 0, -0.25, 0],
  ['upperArmR', 'chest', -0.2, 0.15, 0],
  ['foreArmR', 'upperArmR', 0, -0.29, 0],
  ['handR', 'foreArmR', 0, -0.25, 0],
  ['thighL', 'hips', 0.095, -0.06, 0],
  ['shinL', 'thighL', 0, -0.42, 0],
  ['footL', 'shinL', 0, -0.39, 0],
  ['thighR', 'hips', -0.095, -0.06, 0],
  ['shinR', 'thighR', 0, -0.42, 0],
  ['footR', 'shinR', 0, -0.39, 0],
];

export const B = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

/** Bind-pose world positions (reference scale) keyed by bone name. */
export const BIND = (() => {
  const out = {};
  for (const [name, parent, x, y, z] of BONES) {
    const p = parent ? out[parent] : { x: 0, y: 0, z: 0 };
    out[name] = { x: p.x + x, y: p.y + y, z: p.z + z };
  }
  return out;
})();

/** Create THREE.Bones, adjusting shoulder width by build. Returns { root, list, byName }. */
export function createBones(shoulderScale = 1) {
  const list = [], byName = {};
  for (const [name, parent, x, y, z] of BONES) {
    const b = new THREE.Bone();
    b.name = name;
    const sx = name.startsWith('upperArm') ? x * shoulderScale : x;
    b.position.set(sx, y, z);
    if (parent) byName[parent].add(b);
    list.push(b); byName[name] = b;
  }
  return { root: list[0], list, byName };
}

/** Bones placed on a body's own joints (metres, bind pose, all unrotated). Returns { root, list, byName }. */
export function createBonesAt(joints) {
  const list = [], byName = {};
  for (const [name, parent] of BONES) {
    const b = new THREE.Bone(); b.name = name; b.position.copy(joints[name]);
    if (parent) { b.position.sub(joints[parent]); byName[parent].add(b); }
    list.push(b); byName[name] = b;
  }
  return { root: list[0], list, byName };
}
