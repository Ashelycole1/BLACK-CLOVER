// Dresses the arena with imported CC0 models (see docs/ASSETS.md). Reads public/assets/manifest.json
// (built by tools/build-asset-manifest.mjs); if it's missing, nothing happens and the procedural village stands alone.
// Materials are converted to toon shading so mixed packs match the game's cel look.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toonGradient } from '../characters/skinning.js';
import { applyWind } from './ambience.js';

// How many of each category to place, where, and at what size (metres, longest side)
const PLAN = {
  tree: { count: 14, zone: 'edge', size: [4.5, 7], collide: 0.6 },
  rock: { count: 10, zone: 'edge', size: [0.8, 2], collide: 0.8 },
  bush: { count: 14, zone: 'meadow', size: [0.8, 1.6] },
  flower: { count: 26, zone: 'meadow', size: [0.3, 0.7] },
  barrel: { count: 4, zone: 'village', size: [0.9, 1.1], collide: 0.7 },
  crate: { count: 4, zone: 'village', size: [0.9, 1.2], collide: 0.8 },
  cart: { count: 1, zone: 'village', size: [2.4, 3], collide: 2 },
  light: { count: 3, zone: 'village', size: [2.2, 2.8], collide: 0.4 },
  stall: { count: 3, zone: 'village', size: [3, 4], collide: 2.6 },
  banner: { count: 3, zone: 'village', size: [2.4, 3], collide: 0.4 },
};

export async function dressArena(scene, world, rnd, landmarks = []) {
  let manifest;
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}assets/manifest.json`);
    if (!r.ok || (r.headers.get('content-type') || '').includes('text/html')) return 0;
    manifest = await r.json();
  } catch { return 0; }
  const loader = new GLTFLoader();
  const cache = new Map();
  const load = async (file) => {
    if (!cache.has(file)) cache.set(file, loader.loadAsync(`${import.meta.env.BASE_URL}assets/${file}`).then((g) => toonify(g.scene)).catch(() => null));
    return cache.get(file);
  };
  const byCat = {};
  for (const m of manifest.models) (byCat[m.category] ||= []).push(m);

  const occupied = (x, z, r) => world.boxes.some((b) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r)
    || (Math.abs(x) < 3 && Math.abs(z) < 26) || (Math.abs(z - 2) < 3 && Math.abs(x) < 23); // keep paths clear
  const pick = (zone) => {
    for (let i = 0; i < 40; i++) {
      let x, z;
      if (zone === 'edge') { const a = rnd() * Math.PI * 2, r = 22 + rnd() * 6; x = Math.sin(a) * r; z = Math.cos(a) * r; } else {
        const span = zone === 'village' ? 18 : 26; x = (rnd() - 0.5) * span * 2; z = (rnd() - 0.5) * span * 2;
      }
      if (Math.abs(x) < 28.5 && Math.abs(z) < 28.5 && !occupied(x, z, 1.2)) return [x, z];
    }
    return null;
  };

  let placed = 0;
  // fixed landmarks first (windmill on the horizon, fountain on the square...)
  for (const L of landmarks) {
    const m = (byCat.landmark || []).find((x) => x.name.includes(L.match));
    if (!m) continue;
    const src = await load(m.file); if (!src) continue;
    const obj = src.clone(true);
    fitTo(obj, L.size);
    obj.position.set(L.x, obj.position.y, L.z); obj.rotation.y = L.ry || 0;
    scene.add(obj);
    if (L.collide) world.addBox(L.x, L.z, L.collide, L.collide, 2);
    placed++;
  }
  for (const [cat, plan] of Object.entries(PLAN)) {
    const options = byCat[cat]; if (!options?.length) continue;
    for (let i = 0; i < plan.count; i++) {
      const spot = pick(plan.zone); if (!spot) continue;
      const src = await load(options[Math.floor(rnd() * options.length)].file); if (!src) continue;
      const obj = src.clone(true);
      fitTo(obj, plan.size[0] + rnd() * (plan.size[1] - plan.size[0]));
      obj.position.set(spot[0], obj.position.y, spot[1]); // keep fitTo's ground offset
      obj.rotation.y = rnd() * Math.PI * 2;
      if ((cat === 'tree' || cat === 'bush') && !src.userData.windy) { // sway imported foliage (shared materials: apply once per template)
        src.userData.windy = true;
        src.traverse((o) => { if (o.isMesh) applyWind(o.material, { amp: cat === 'tree' ? 0.1 : 0.05, freq: 1.3, mode: 'tree', base: cat === 'tree' ? 1.8 : 0.3, scale: 0.3 }); });
      }
      scene.add(obj);
      if (plan.collide) world.addBox(spot[0], spot[1], plan.collide, plan.collide, 2);
      placed++;
    }
  }
  console.info(`[assets] dressed the arena with ${placed} imported models`);
  return placed;
}

function fitTo(obj, size) {
  const box = new THREE.Box3().setFromObject(obj), s = new THREE.Vector3();
  box.getSize(s);
  const k = size / Math.max(s.x, s.y, s.z, 0.001);
  obj.scale.setScalar(k);
  obj.position.y = -box.min.y * k; // sit on the ground
}

function toonify(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const conv = (m) => new THREE.MeshToonMaterial({ color: m.color || 0xffffff, map: m.map || null, gradientMap: toonGradient(),
      transparent: m.transparent, alphaTest: m.alphaTest || (m.map && m.transparent ? 0.4 : 0), side: m.side, vertexColors: !!o.geometry.attributes.color });
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
  return root;
}
