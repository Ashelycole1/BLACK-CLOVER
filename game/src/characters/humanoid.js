// Skinned humanoid built on a real human body (humanBody.js): garments are cut from the body surface and draped over it.
// Input: a "looks" spec (data/characters/looks.js). lod 'hero' (about 15k triangles) or 'crowd' (about 5k).
// API: const h = buildHumanoid(looks); scene.add(h.root); h.bones.head ...; h.flash(t); h.attach(mesh, 'handR'); h.blink(true)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { B, createBonesAt } from './rig.js';
import { paint, skinByHeight, skinRigid, bodyMaterial, SURFACE } from './skinning.js';
import { humanBody, cut, extract, drape, toGeometry } from './humanBody.js';
import { faceTexture, eyeTexture, FACE_SPAN, FACE_DROP } from './faceTexture.js';
import { shoeGeometry } from './shoe.js';
import { buildHair } from './hair.js';
import { buildWeapon } from './weapons.js';

const REF_HEIGHT = 1.76, SOLE = 0x15110f;
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildHumanoid(L, lod = 'hero') {
  const o = { sleeve: 'elbow', bootTop: 0.3, belt: 0x3b2a1d, ...L.outfit }, M = humanBody(L, lod), J = M.J, hero = lod === 'hero', relax = hero ? 1 : 0.35;
  const parts = [], soft = (n) => Math.max(1, Math.round(n * relax));
  const add = (geo, colour, skin, kind) => { geo = paint(geo, colour, false, () => kind); parts.push(typeof skin === 'number' ? skinRigid(geo, skin) : skinByHeight(geo, skin)); };
  const garment = (keep, colour, ease, smooth, kind = SURFACE.cloth, folds = 0.0022, edge = 0.35) => { const g = extract(M, keep); if (g.T.length) parts.push(toGeometry(drape(g, ease, soft(smooth), edge, folds), colour, kind)); };

  // ---- garment lines, placed from this body's own joints ----
  const eye = J.eyeL.y, waist = J.hips.y + 0.03, neck = J.neck.y - 0.03, up = J.upperArmL.y, el = J.foreArmL.y, wr = J.handL.y;
  const shin = (y) => J.footL.y + ((y - 0.11) / 0.365) * (J.shinL.y - J.footL.y), boot = shin(o.bootTop), sock = o.sockTop ? shin(o.sockTop) : 0;
  const bareArms = o.sleeve === 'none', hem = o.sleeve === 'long' ? wr + 0.015 : o.sleeve === 'elbow' ? el - 0.02 : el + 0.1, bareLegs = (o.legs ?? o.pants) === L.skin, shorts = J.thighL.y - 0.16, instep = J.footL.y + 0.004;
  const isArm = (v) => v.arm > 0.5, limb = (v) => v.arm > 0.45, trunk = (v) => v.arm < 0.6 && v.y > J.shinL.y;
  const collar = (v) => (o.highCollar ? v.y - (neck + 0.05 - v.z * 0.42) : v.y - (neck + 0.024 - (v.z - J.neck.z) * 0.5)), vee = (v) => Math.abs(v.x) - Math.max(0, v.y - (J.chest.y + 0.12)) * 0.42, open = (v) => Math.abs(v.x) - 0.035 - Math.max(0, v.y - waist) * 0.09, front = (v) => v.z > 0.03 && v.arm < 0.6 && v.y > waist - 0.05;
  cut(M, (v) => v.y - (waist - 0.022), trunk); cut(M, (v) => v.y - (waist + 0.018), trunk); cut(M, collar, (v) => v.y > up - 0.06 && v.arm < 0.6);
  if (bareArms) cut(M, (v) => v.arm - 0.5, (v) => v.y > el); else cut(M, (v) => v.y - hem, limb);
  cut(M, (v) => v.y - (wr + 0.004), limb);
  const legs = (v) => v.arm < 0.4 && v.y < J.hips.y; cut(M, (v) => v.y - boot, legs); if (sock) cut(M, (v) => v.y - sock, legs); if (bareLegs) cut(M, (v) => v.y - shorts, legs); cut(M, (v) => v.y - instep, legs);
  if (o.vNeck) cut(M, vee, (v) => front(v) && v.y > J.chest.y); if (o.jacket) cut(M, open, front);

  const region = (v) => { // which layer covers this bit of body
    if (isArm(v)) return !bareArms && v.y > hem ? 'sleeve' : v.y < wr + 0.004 && o.gloves ? 'glove' : 'skin';
    if (v.y < J.hips.y - 0.02 && v.y < waist - 0.03) return v.y < boot ? (v.y < instep ? 'foot' : 'boot') : v.y < sock ? 'sock' : bareLegs ? (v.y > shorts ? 'pants' : 'skin') : 'pants';
    if (v.y < waist - 0.022) return 'pants';
    if (v.y < waist + 0.018) return 'belt';
    if (v.y > up - 0.06 && collar(v) > 0) return 'skin';
    if (o.vNeck && front(v) && v.y > J.chest.y && vee(v) < 0) return 'skin';
    return o.jacket && !(front(v) && open(v) < 0) ? 'jacket' : 'shirt';
  }, on = (...n) => (v) => n.includes(region(v));

  // ---- layers ----
  const lidLine = new THREE.Color(L.skin).multiply(new THREE.Color(0.22, 0.13, 0.12)).getHex(), rEye = (J.eyeSizeL.x + J.eyeSizeL.y) / 2, lidShade = (v) => { const d = Math.hypot(Math.abs(v.x) - J.eyeL.x, v.y - eye, v.z - J.eyeL.z); return v.head > 0.9 && d < rEye * 1.07 ? lidLine : L.skin; };
  { const g = extract(M, on('skin')); parts.push(toGeometry(g, lidShade, SURFACE.skin)); }
  const blouse = (v) => 0.009 + 0.012 * Math.exp(-(((v.y - waist - 0.055) / 0.045) ** 2)), sleeveEase = (v) => 0.009 + 0.008 * step(up, el, v.y) + (o.sleeve === 'short' ? 0.004 : 0);
  garment(on('shirt', ...(o.jacket ? [] : ['sleeve'])), o.shirt, (v) => (isArm(v) ? sleeveEase(v) : blouse(v)), 9);
  if (o.jacket) garment(on('jacket', 'sleeve'), o.jacket, (v) => (isArm(v) ? sleeveEase(v) + 0.003 : blouse(v) + 0.008), 10, SURFACE.cloth, 0.0026, 0.8);
  garment(on('pants'), bareLegs && L.skin === o.pants ? o.shirt : o.pants, (v) => 0.008 + 0.011 * step(J.thighL.y, J.shinL.y, v.y) + 0.006 * step(boot + 0.12, boot, v.y), 9, SURFACE.cloth, 0.003);
  garment(on('sock'), o.socks ?? o.pants, 0.005, 5); garment(on('belt'), o.belt, 0.021, 12, SURFACE.leather, 0, 0.9);
  garment(on('boot'), o.boots, (v) => 0.009 + 0.007 * step(boot - 0.09, boot, v.y), 12, SURFACE.leather, 0.0012, 0.95);
  for (const s of [1, -1]) { const shoe = shoeGeometry(M, s, s > 0 ? J.footL : J.footR), bone = s > 0 ? B.footL : B.footR; add(shoe.upper, o.boots, bone, SURFACE.leather); add(shoe.sole, SOLE, bone, SURFACE.leather); }
  garment(on('glove'), o.gloves, 0.003, 1, SURFACE.leather, 0.0005);
  const surfaceZ = (x, y) => { let z = 0; for (let i = 0; i < M.P.length; i += 3) if (Math.abs(M.P[i] - x) < 0.03 && Math.abs(M.P[i + 1] - y) < 0.03) z = Math.max(z, M.P[i + 2]); return z; };
  add(new THREE.TorusGeometry(0.02, 0.0045, 6, 4).rotateZ(Math.PI / 4).scale(1.25, 1, 1).translate(0, waist - 0.002, surfaceZ(0, waist) + 0.026), o.buckle ?? 0xb8962e, B.hips, SURFACE.leather);
  for (const s of [1, -1]) {
    const x = s * J.handL.x, z = J.handL.z, chain = [[s > 0 ? B.foreArmL : B.foreArmR, Infinity]];
    if (o.cuffs) add(new THREE.TorusGeometry(0.043, 0.008, 6, 18).rotateX(Math.PI / 2).translate(x, hem, z), o.cuffs, chain, SURFACE.cloth);
    if (o.bracelet && s > 0) add(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 18, 1, true).translate(x, wr + 0.02, z), o.bracelet, chain, SURFACE.leather);
  }

  // ---- hair: a scalp lifted from the real skull with a natural hairline, plus the style's locks ----
  const k = (REF_HEIGHT - eye) / 0.109; let z0 = 9, z1 = -9; for (let i = 0; i < M.P.length; i += 3) if (M.P[i + 1] > eye + 0.02) { z0 = Math.min(z0, M.P[i + 2]); z1 = Math.max(z1, M.P[i + 2]); }
  const C = { x: 0, y: eye + 0.018 * k, z: (z0 + z1) / 2 }, R = 0.099 * k, hood = L.hair.style === 'hood';
  const hairline = (v) => { const a = Math.abs(Math.atan2(v.x, v.z - C.z)); return v.y - eye - k * (0.066 - 0.05 * step(0.75, 1.2, a) + 0.032 * step(1.25, 1.5, a) - 0.115 * step(1.85, 2.4, a)); }, onHead = (v) => v.head > 0.9 && v.y > eye - 0.09 * k;
  if (!hood && L.hair.style !== 'none') { cut(M, hairline, onHead); const buzz = L.hair.style === 'buzz'; garment((v) => onHead(v) && hairline(v) > 0, L.hair.color, buzz ? 0.0035 : 0.011, 2, SURFACE.hair, buzz ? 0 : 0.002, 0.15); }
  const { locks, tone } = buildHair(L.hair.style, C, R, hero), base = new THREE.Color(L.hair.color), shade = new THREE.Color();
  locks.forEach((g, i) => {
    const strand = g.attributes.strand; if (strand) g.deleteAttribute('strand');
    add(g, shade.copy(base).multiplyScalar(tone[i]).getHex(), B.head, hood ? SURFACE.cloth : SURFACE.hair);
    if (strand) parts[parts.length - 1].setAttribute('surface', strand); // position across the lock, so strands run along it
  });
  if (L.headband) { const b = [eye + 0.043 * k, eye + 0.068 * k]; for (const y of b) cut(M, (v) => v.y - y, onHead); garment((v) => onHead(v) && v.y > b[0] && v.y < b[1], L.headband, 0.014, 3, SURFACE.cloth, 0, 0.9); add(new THREE.BoxGeometry(0.034, 0.02, 0.006).translate(0, (b[0] + b[1]) / 2, z1 + 0.015), 0xd4af37, B.head, SURFACE.leather); }

  // ---- cloak: falls from the neck over the shoulders, then hangs in folds ----
  if (o.robe) {
    const r = o.robe, len = r.length ?? 0.45, seg = 52, rows = 14, a0 = r.thetaStart ?? Math.PI * 0.32, a1 = r.theta ?? Math.PI * 1.36, sw = J.upperArmL.x + 0.085, top = neck + 0.035, flare = (r.flare ?? 0.3) - 0.2, pos = [], idx = [];
    for (let i = 0; i <= rows; i++) for (let s = 0; s <= seg; s++) {
      const a = a0 + (a1 * s) / seg, t = i / rows, over = step(0, 0.3, t), hang = Math.max(0, (t - 0.22) / 0.78), fold = (0.05 * Math.sin(a * 11 + Math.sin(a * 3) * 1.5) + 0.024 * Math.sin(a * 23 + 1)) * step(0.15, 1, t);
      const rx = (0.078 + (sw - 0.078) * over + flare * hang) * (1 + fold), rz = (0.078 + 0.075 * over + flare * hang * 0.9) * (1 + fold), y = t < 0.22 ? top - (top - up - 0.045) * Math.pow(t / 0.22, 1.7) : up + 0.045 - hang * (len - (top - up - 0.045));
      pos.push(Math.sin(a) * rx, y + 0.014 * Math.sin(a * 5) * hang * hang, Math.cos(a) * rz + 0.01); if (i < rows && s < seg) { const q = i * (seg + 1) + s; idx.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
    }
    const cape = new THREE.BufferGeometry(); cape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cape.setIndex(idx); cape.computeVertexNormals();
    add(cape, r.color, [[B.chest, Infinity], [B.spine, J.chest.y - 0.02]], SURFACE.cloth);
    const roll = new THREE.TorusGeometry(0.09, 0.03, 10, 28, Math.PI * 1.25), rp = roll.attributes.position; // collar roll, tapering to its ends
    for (let i = 0; i < rp.count; i++) { const a = Math.atan2(rp.getY(i), rp.getX(i)), t = roll.attributes.uv.getX(i), q = 0.12 + 0.88 * Math.pow(Math.sin(Math.PI * t), 0.6), cx = Math.cos(a) * 0.09, cy = Math.sin(a) * 0.09; rp.setXYZ(i, cx + (rp.getX(i) - cx) * q, cy + (rp.getY(i) - cy) * q, rp.getZ(i) * q); }
    roll.computeVertexNormals();
    add(roll.rotateZ(-Math.PI * 0.125).rotateX(Math.PI / 2).rotateY(Math.PI).scale(1.05, 0.9, 1).translate(0, top + 0.005, 0.0), r.color, B.chest, SURFACE.cloth);
    if (r.emblem) add(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 16).rotateX(Math.PI / 2).translate(0.085, up - 0.01, surfaceZ(0.085, up - 0.01) + 0.03), r.emblem, B.chest, SURFACE.leather);
  }

  // ---- assemble ----
  const geo = mergeGeometries(parts); for (const p of parts) p.dispose(); geo.computeBoundingSphere();
  const bones = createBonesAt(J), mesh = new THREE.SkinnedMesh(geo, bodyMaterial()); mesh.name = 'bodyMesh';
  mesh.add(bones.root); mesh.updateMatrixWorld(true); // bones must be placed before the skeleton computes its bind pose
  mesh.bind(new THREE.Skeleton(bones.list)); mesh.castShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6); // fixed and roomy: animation stays inside it
  const root = new THREE.Group(), body = new THREE.Group(), scale = L.height / REF_HEIGHT; // root: feet on the ground, faces +Z; body: rolled and tilted by the animator
  body.scale.setScalar(scale); body.add(mesh); root.add(body);

  // ---- face overlay, eyeballs and lids ride on the head bone ----
  const H = J.head, f = extract(M, (v) => v.head > 0.9 && v.nz > 0.12 && v.y > eye - 0.115 * k && v.y < eye + 0.06 * k), fg = new THREE.BufferGeometry(), uv = [];
  for (let i = 0; i < f.P.length; i += 3) uv.push(0.5 + f.P[i] / (FACE_SPAN * k), 0.5 + (f.P[i + 1] - eye + FACE_DROP * k) / (FACE_SPAN * k));
  fg.setAttribute('position', new THREE.Float32BufferAttribute(f.P, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(f.N, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(f.T); fg.translate(-H.x, -H.y, -H.z);
  const browColor = new THREE.Color(hood ? 0x3a2a22 : L.hair.color).multiplyScalar(0.45).getHex();
  const face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: faceTexture({ skin: L.skin, browColor, stubble: !!L.stubble, scar: !!L.scar, ...L.face }, J, L.name + L.height), roughness: 0.55, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const balls = [], lidMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(L.skin).multiplyScalar(0.85), roughness: 0.6, side: THREE.DoubleSide });
  bones.byName.head.add(face);
  for (const e of [J.eyeL, J.eyeR]) {
    const s = new THREE.SphereGeometry(rEye * 0.985, 20, 14), p = s.attributes.position, u = s.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + (p.getX(i) / rEye) * 0.5, 0.5 + (p.getY(i) / rEye) * 0.5);
    balls.push(s.translate(e.x - H.x, e.y - H.y, e.z - H.z));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(rEye * 1.03, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), lidMat); lid.name = 'lid'; lid.position.set(e.x - H.x, e.y - H.y, e.z - H.z); lid.rotation.x = 0.35; lid.visible = false; bones.byName.head.add(lid);
  }
  bones.byName.head.add(new THREE.Mesh(mergeGeometries(balls), new THREE.MeshStandardMaterial({ map: eyeTexture(L.eyes), roughness: 0.16 })));
  if (L.weapon) {
    const w = buildWeapon(L.weapon.id); w.scale.setScalar(L.weapon.scale ?? 1);
    w.rotation.set(Math.PI / 2, 0, 0); w.position.set(0.024, -0.088, 0.012); // through the closed fist, blade forward
    bones.byName.handR.add(w);
  }
  return handle({ root, body, mesh, bones: bones.byName, looks: L, scale });
}

/** The object the rest of the game works with. */
function handle(h) {
  const m = h.mesh.material, lids = []; h.root.traverse((o) => { if (o.name === 'lid') lids.push(o); });
  return Object.assign(h, {
    skeleton: h.mesh.skeleton, weapon: null,
    attach: (obj, bone) => { h.bones[bone].add(obj); return obj; },
    flash: (a) => { m.emissive.setScalar(a); }, tint: (hex, a) => { m.emissive.setHex(hex).multiplyScalar(a); }, setDark: (on) => { m.color.setScalar(on ? 0.35 : 1); },
    blink: (on) => { for (const l of lids) l.visible = on; }, dispose: () => { m.dispose(); },
  });
}

// ---- crowds: build each look once, clone per enemy (shares geometry; own material + skeleton) ----
const templates = new Map();
export function spawnHumanoid(looks, key = looks.name + looks.height) {
  if (!templates.has(key)) templates.set(key, buildHumanoid(looks, looks.lod ?? 'crowd'));
  const t = templates.get(key), root = cloneSkinned(t.root), body = root.children[0], mesh = body.getObjectByName('bodyMesh'), bones = {};
  mesh.material = bodyMaterial(); // own material so hit flashes are per enemy
  for (const b of mesh.skeleton.bones) bones[b.name] = b;
  return handle({ root, body, mesh, bones, looks, scale: t.scale });
}
