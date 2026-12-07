// Procedural skinned humanoid: one SkinnedMesh (1 draw call) + one outline hull (1 draw call) per character.
// Built from a "looks" spec (game/src/data/characters/looks.js) derived from research/CHARACTER_DESIGNS.md.
// API: const h = buildHumanoid(looks); scene.add(h.root); h.bones.head ...; h.flash(t); h.attach(mesh, 'handR')
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { B, BIND, createBones } from './rig.js';
import { paint, skinByHeight, skinRigid, lathe, limb, outlineMaterial, toonGradient, celMaterial } from './skinning.js';
import { faceTexture } from './faceTexture.js';
import { buildHair } from './hair.js';
import { buildWeapon } from './weapons.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const REF_HEIGHT = 1.76; // head top of the reference body (before hair)
const HEAD_C = { x: 0, y: 1.63, z: 0 };
const HEAD_R = 0.122;

export function buildHumanoid(L) {
  const bd = { shoulder: 1, muscle: 1, hip: 1, head: 1.15, ...L.build }; // anime: larger heads
  const o = { sleeve: 'elbow', bootTop: 0.3, belt: 0x3b2a1d, ...L.outfit };
  const parts = [];
  const add = (geo, color, skin, quads = false) => {
    geo = paint(geo, color, quads);
    if (geo.attributes.uv) geo.deleteAttribute('uv');
    parts.push(typeof skin === 'number' ? skinRigid(geo, skin) : skinByHeight(geo, skin));
  };
  const m = bd.muscle, ax = BIND.upperArmL.x * bd.shoulder;

  // ---- torso: shirt/jacket above the belt, pants below ----
  const vNeck = o.vNeck ? (x, y, z) => z > 0 && y > 1.3 && Math.abs(x) < (y - 1.3) * 0.7 : () => false;
  const open = o.jacket ? (x, y, z) => z > 0 && Math.abs(Math.atan2(x, z)) < 0.3 && y > 0.98 : () => false; // straight front strip
  const tm = Math.sqrt(m); // torso grows slower than limbs so muscular builds don't turn into barrels
  const torsoKeys = [[0.1, 0.84], [0.155 * bd.hip, 0.9], [0.135, 1.04], [0.148 * tm, 1.17], [0.162 * tm, 1.3], [0.152 * tm, 1.4], [0.07, 1.46]];
  const torsoProfile = [];
  for (let i = 0; i < torsoKeys.length - 1; i++) { // subdivide each span into 3 rings
    const [r0, y0] = torsoKeys[i], [r1, y1] = torsoKeys[i + 1];
    for (let k = 0; k < 4; k++) torsoProfile.push([r0 + (r1 - r0) * k / 4, y0 + (y1 - y0) * k / 4]);
  }
  torsoProfile.push(torsoKeys[torsoKeys.length - 1]);
  add(lathe(torsoProfile, 16, 1.22 * Math.min(bd.shoulder, 1.1), 0.78), (x, y, z) => {
    if (y < 0.92) return o.pants;
    if (y < 0.98) return o.belt;
    if (vNeck(x, y, z)) return L.skin;
    if (o.jacket && !open(x, y, z)) return o.jacket;
    return o.shirt;
  }, [[B.chest, Infinity], [B.spine, 1.2], [B.hips, 1.02]], true);
  add(limb(0, 0, 1.53, 1.4, 0.048, 0.055, 1), L.skin, [[B.head, Infinity], [B.neck, 1.5], [B.chest, 1.42]]);
  if (o.highCollar) add(new THREE.CylinderGeometry(0.068, 0.078, 0.07, 14, 1, true).translate(0, 1.47, 0), o.highCollar, [[B.neck, Infinity], [B.chest, 1.45]]);
  if (o.jacket) for (const s2 of [1, -1]) // lapels
    add(new THREE.BoxGeometry(0.06, 0.16, 0.012).rotateZ(s2 * 0.35).translate(s2 * 0.075, 1.34, 0.13), o.jacket, B.chest);
  add(new THREE.BoxGeometry(0.05, 0.04, 0.02).translate(0, 0.95, 0.125 * bd.hip), o.buckle ?? 0xb8962e, B.hips); // belt buckle

  // ---- head + face ----
  const hs = bd.head;
  const head = new THREE.SphereGeometry(HEAD_R, 18, 12).scale(0.92 * hs, 1.05 * hs, 1.0 * hs).translate(0, HEAD_C.y, 0);
  add(head, L.skin, B.head);
  add(new THREE.SphereGeometry(0.085, 12, 8).scale(0.9 * hs, 0.85 * hs, 0.95 * hs).translate(0, 1.575, 0.018),
    L.stubble ? (x, y, z) => (y < 1.585 && z > -0.02 ? L.stubble : L.skin) : L.skin, B.head);
  for (const s of [1, -1]) add(new THREE.SphereGeometry(0.026, 8, 6).scale(0.4, 1, 0.7).translate(s * 0.11 * hs, 1.62, -0.005), L.skin, B.head);
  add(new THREE.ConeGeometry(0.009, 0.022, 5).rotateX(Math.PI / 2).translate(0, 1.6, 0.118 * hs), L.skin, B.head); // nose bump
  // eyes, brows and mouth are painted on a face patch (faceTexture.js), attached to the head bone below

  // ---- hair + headwear ----
  for (const g of buildHair(L.hair.style, HEAD_C, HEAD_R * hs)) add(g, L.hair.color, B.head);
  if (L.headband) {
    add(new THREE.CylinderGeometry(0.127 * hs, 0.127 * hs, 0.032, 14, 1, true).scale(0.93, 1, 1.02).translate(0, 1.672, -0.002),
      L.headband, B.head);
    add(new THREE.BoxGeometry(0.04, 0.026, 0.01).translate(0, 1.672, 0.128 * hs), 0xd4af37, B.head);
  }

  // ---- arms ----
  for (const s of [1, -1]) {
    const x = s * ax, up = s > 0 ? B.upperArmL : B.upperArmR, fo = s > 0 ? B.foreArmL : B.foreArmR, ha = s > 0 ? B.handL : B.handR;
    const chain = [[up, Infinity], [fo, 1.1], [ha, 0.865]];
    const sleeveTo = o.sleeve === 'long' ? 0.89 : o.sleeve === 'elbow' ? 1.08 : o.sleeve === 'short' ? 1.25 : 9;
    const armColor = (px, y) => (y > sleeveTo ? (o.jacket || o.shirt) : L.skin);
    add(new THREE.SphereGeometry(0.066 * m, 10, 8).translate(x, 1.385, 0), armColor, chain);
    add(limb(x, 0, 1.4, 1.1, 0.056 * m, 0.045 * m, 1.1, 8), armColor, chain, true);
    add(new THREE.SphereGeometry(0.045 * m, 8, 6).translate(x, 1.1, 0), armColor, chain);
    add(limb(x, 0, 1.1, 0.87, 0.048 * m, 0.034 * m, 1.12, 8), armColor, chain, true);
    const hand = o.gloves || L.skin;
    add(new THREE.SphereGeometry(0.042, 10, 8).scale(0.85, 1.0, 0.6).translate(x, 0.835, 0.005), hand, chain); // palm
    add(new THREE.CapsuleGeometry(0.018, 0.045, 3, 6).scale(1, 1, 0.8).translate(x, 0.79, 0.012), hand, chain); // fingers (curled block)
    add(new THREE.CapsuleGeometry(0.012, 0.03, 3, 6).rotateZ(s * 0.6).translate(x - s * 0.03, 0.83, 0.025), hand, chain); // thumb
    if (o.cuffs) add(new THREE.TorusGeometry(0.044 * m, 0.01, 5, 12).rotateX(Math.PI / 2).translate(x, o.sleeve === 'long' ? 0.89 : 1.08, 0), o.cuffs, chain);
    if (o.bracelet && s > 0) add(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8, 1, true).translate(x, 0.9, 0), o.bracelet, chain);
  }

  // ---- legs ----
  for (const s of [1, -1]) {
    const x = s * 0.095, th = s > 0 ? B.thighL : B.thighR, sh = s > 0 ? B.shinL : B.shinR, ft = s > 0 ? B.footL : B.footR;
    const chain = [[th, Infinity], [sh, 0.475], [ft, 0.11]];
    const legColor = (px, y) => (y < o.bootTop ? o.boots : y < (o.sockTop || 0) ? o.socks : (o.legs ?? o.pants));
    add(limb(x, 0, 0.93, 0.48, 0.082 * m, 0.056, 1.08, 8), legColor, chain, true);
    add(new THREE.SphereGeometry(0.056, 8, 6).translate(x, 0.475, 0), legColor, chain);
    add(limb(x, 0, 0.48, 0.1, 0.058, 0.04, 1.12, 8), legColor, chain, true);
    add(new THREE.TorusGeometry(0.05, 0.012, 5, 12).rotateX(Math.PI / 2).translate(x, o.bootTop, 0), o.boots, chain); // boot cuff
    add(new THREE.SphereGeometry(0.06, 8, 6).scale(0.85, 0.55, 1.75).translate(x, 0.05, 0.045), o.boots, chain);
  }

  // ---- robe / cloak ----
  if (o.robe) {
    const r = o.robe;
    const cape = new THREE.CylinderGeometry(0.2, r.flare ?? 0.3, r.length ?? 0.45, 16, 3, true, r.thetaStart ?? Math.PI * 0.32, r.theta ?? Math.PI * 1.36);
    cape.scale(1.15 * bd.shoulder, 1, 0.95).translate(0, 1.44 - (r.length ?? 0.45) / 2, -0.01);
    { // wavy hem so the cloth doesn't read as a cylinder
      const p = cape.attributes.position, bottom = 1.44 - (r.length ?? 0.45);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), k = Math.max(0, 1 - (y - bottom) / 0.25);
        p.setY(i, y + Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 7) * 0.025 * k);
      }
    }
    add(new THREE.TorusGeometry(0.12, 0.05, 7, 14, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1.1, 1, 0.9).translate(0, 1.47, -0.07), r.color, B.chest); // hood
    add(cape, r.color, [[B.chest, Infinity], [B.spine, 1.18]]);
    add(new THREE.TorusGeometry(0.115, 0.022, 6, 16).rotateX(Math.PI / 2).scale(1.15, 1, 1).translate(0, 1.445, -0.005), r.color, B.chest);
    if (r.emblem) add(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10).rotateX(Math.PI / 2).translate(0.13, 1.33, 0.16), r.emblem, B.chest);
  }

  // ---- assemble ----
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  geo.computeBoundingSphere();
  const bones = createBones(bd.shoulder);
  const mat = celMaterial({ side: THREE.DoubleSide });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(bones.root);
  mesh.updateMatrixWorld(true); // bone world matrices must be current before the skeleton computes bind inverses
  const skeleton = new THREE.Skeleton(bones.list);
  mesh.bind(skeleton);
  mesh.castShadow = true;
  mesh.frustumCulled = false; // bounds don't follow animation; characters are always near the camera anyway
  const outline = new THREE.SkinnedMesh(geo, outlineMaterial(L.outline ?? 0x15131b, 0.011));
  outline.bind(skeleton, mesh.bindMatrix);
  outline.frustumCulled = false;

  const root = new THREE.Group(); // feet on the ground, faces +Z
  const scale = L.height / REF_HEIGHT;
  const body = new THREE.Group(); // animator rolls/tilts this
  body.scale.setScalar(scale);
  body.add(mesh, outline);
  root.add(body);

  const h = { root, body, mesh, outline, skeleton, bones: bones.byName, looks: L, scale, weapon: null };
  h.attach = (obj, boneName) => { h.bones[boneName].add(obj); return obj; };
  h.flash = (amount) => { mat.emissive.setScalar(amount); };
  h.tint = (hex, amount) => { mat.emissive.setHex(hex).multiplyScalar(amount); };
  h.setDark = (on) => { mat.color.setScalar(on ? 0.35 : 1); };
  // painted anime face on a curved patch hugging the front of the head
  const F = L.face || {};
  const faceGeo = new THREE.SphereGeometry(HEAD_R * 1.006, 18, 10, Math.PI / 2 - 1.05, 2.1, Math.PI * 0.32, Math.PI * 0.42);
  faceGeo.scale(0.92 * hs, 1.05 * hs, 1.0 * hs);
  const faceMesh = new THREE.Mesh(faceGeo, new THREE.MeshToonMaterial({
    map: faceTexture({ eyes: L.eyes, brow: L.browAngle, browColor: '#' + new THREE.Color(L.hair.color).multiplyScalar(0.7).getHexString(), stubble: !!L.stubble, scar: !!L.scar, ...F }, L.name),
    transparent: true, alphaTest: 0.08, gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2,
  }));
  faceMesh.position.set(0, HEAD_C.y - BIND.head.y, 0);
  h.attach(faceMesh, 'head');
  h.face = faceMesh;
  const faceSpec = { eyes: L.eyes, brow: L.browAngle, browColor: '#' + new THREE.Color(L.hair.color).multiplyScalar(0.7).getHexString(), stubble: !!L.stubble, scar: !!L.scar, ...F };
  h.faceMaps = { open: faceMesh.material.map, closed: faceTexture(faceSpec, L.name, true) };
  if (L.weapon) {
    const w = buildWeapon(L.weapon.id);
    w.scale.setScalar(L.weapon.scale ?? 1);
    w.rotation.set(Math.PI / 2, 0, 0); // blade forward from the fist
    w.position.set(0, -0.04, 0.0);
    h.weapon = h.attach(w, 'handR');
  }
  return h;
}

// ---- cloning: build each look once, clone per enemy (shares geometry, own materials + skeleton) ----

const templates = new Map();

export function spawnHumanoid(looks, key = looks.name) {
  if (!templates.has(key)) templates.set(key, buildHumanoid(looks));
  const t = templates.get(key);
  const root = cloneSkinned(t.root);
  const body = root.children[0];
  const meshes = body.children.filter((c) => c.isSkinnedMesh);
  const mesh = meshes[0], outline = meshes[1];
  mesh.material = mesh.material.clone(); // own material so hit flashes are per enemy
  const bones = {};
  mesh.skeleton.bones.forEach((b) => { bones[b.name] = b; });
  const h = { root, body, mesh, outline, skeleton: mesh.skeleton, bones, looks, scale: t.scale, weapon: null, faceMaps: t.faceMaps };
  root.traverse((o) => { if (o.isMesh && o.material?.map === t.faceMaps?.open) { h.face = o; o.material = o.material.clone(); } }); // own face material so blinks are per character
  h.attach = (obj, boneName) => { h.bones[boneName].add(obj); return obj; };
  h.flash = (amount) => { mesh.material.emissive.setScalar(amount); };
  h.tint = (hex, amount) => { mesh.material.emissive.setHex(hex).multiplyScalar(amount); };
  h.setDark = (on) => { mesh.material.color.setScalar(on ? 0.35 : 1); };
  h.dispose = () => { mesh.material.dispose(); };
  return h;
}
