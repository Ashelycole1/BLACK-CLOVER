// VRM (VRoid Studio) characters: the route to true anime-quality models. Make the character yourself in
// VRoid Studio (free), export .vrm to game/public/models/<id>.vrm and it replaces the procedural body.
// Our procedural animator still drives it: it writes to proxy bones in OUR convention (bind pose = arms
// down, see rig.js) and sync() converts each rotation to VRM normalized bones (rest = T-pose):
//   L_vrm = C_parent^-1 * R_ours * C_bone, where C rotates the T-pose arm down to our bind pose.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { BONES, BIND } from './rig.js';
import { buildWeapon } from './weapons.js';

const MAP = {
  hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head',
  upperArmL: 'leftUpperArm', foreArmL: 'leftLowerArm', handL: 'leftHand',
  upperArmR: 'rightUpperArm', foreArmR: 'rightLowerArm', handR: 'rightHand',
  thighL: 'leftUpperLeg', shinL: 'leftLowerLeg', footL: 'leftFoot',
  thighR: 'rightUpperLeg', shinR: 'rightLowerLeg', footR: 'rightFoot',
};
const ARM_DOWN = THREE.MathUtils.degToRad(84); // T-pose -> arms (almost) straight down
const Z = new THREE.Vector3(0, 0, 1);
const C_L = new THREE.Quaternion().setFromAxisAngle(Z, -ARM_DOWN); // left arm points +X in T-pose
const C_R = new THREE.Quaternion().setFromAxisAngle(Z, ARM_DOWN);
const I = new THREE.Quaternion();
const baseOf = (name) => (name.endsWith('L') && /Arm|hand/.test(name) ? C_L : name.endsWith('R') && /Arm|hand/.test(name) ? C_R : I);

const _q = new THREE.Quaternion(), _inv = new THREE.Quaternion();

/** True if a real file (not Vite's HTML fallback) exists at url. */
export async function vrmExists(url) {
  try {
    const r = await fetch(url, { method: 'HEAD' });
    return r.ok && !(r.headers.get('content-type') || '').includes('text/html');
  } catch { return false; }
}

export async function loadVrmCharacter(url, looks) {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons?.(gltf.scene);
  VRMUtils.rotateVRM0(vrm); // VRM 0.x faces -Z; make every model face +Z like ours
  vrm.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); body.add(vrm.scene);
  // fit to the canon height from research (looks.height)
  const box = new THREE.Box3().setFromObject(vrm.scene);
  const scale = looks.height / Math.max(0.5, box.max.y - box.min.y);
  vrm.scene.scale.setScalar(scale);

  // proxy bones the animator writes to (our conventions)
  const bones = {};
  for (const [name] of BONES) { bones[name] = new THREE.Object3D(); bones[name].name = name; }
  bones.hips.position.y = BIND.hips.y;
  const nodes = {};
  for (const [name, vname] of Object.entries(MAP)) nodes[name] = vrm.humanoid.getNormalizedBoneNode(vname);
  const hipsRest = nodes.hips ? nodes.hips.position.clone() : new THREE.Vector3();
  const parentOf = Object.fromEntries(BONES.map(([n, p]) => [n, p]));

  const h = { root, body, bones, looks, vrm, isVrm: true, scale, weapon: null, mesh: null };

  h.sync = (dt = 0) => {
    for (const [name] of BONES) {
      const node = nodes[name]; if (!node) continue;
      const p = parentOf[name];
      _q.setFromEuler(bones[name].rotation); // R_ours
      _inv.copy(p ? baseOf(p) : I).invert();
      node.quaternion.copy(_inv).multiply(_q).multiply(baseOf(name));
    }
    if (nodes.hips) nodes.hips.position.y = hipsRest.y + (bones.hips.position.y - BIND.hips.y) / scale;
    vrm.update(dt);
  };

  const mats = [];
  vrm.scene.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.push(m)); });
  h.flash = (amount) => { for (const m of mats) { if (m.emissive) m.emissive.setScalar(amount * 0.8); } };
  h.setDark = (on) => { for (const m of mats) { if (m.color) m.color.setScalar(on ? 0.4 : 1); } };
  h.attach = (obj, boneName) => {
    const node = nodes[boneName]; if (!node) return obj;
    // express OUR bone-local transform in the VRM normalized frame: wrap with C^-1
    const wrap = new THREE.Group();
    wrap.quaternion.copy(baseOf(boneName)).invert();
    wrap.scale.setScalar(1 / scale);
    wrap.add(obj); node.add(wrap);
    return obj;
  };
  if (looks.weapon) {
    const w = buildWeapon(looks.weapon.id);
    w.scale.setScalar(looks.weapon.scale ?? 1);
    w.rotation.set(Math.PI / 2, 0, 0);
    w.position.set(0, -0.04, 0);
    h.weapon = h.attach(w, 'handR');
  }
  h.sync(0);
  return h;
}
