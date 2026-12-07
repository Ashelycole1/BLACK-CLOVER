// Loads our Forma-built props (public/assets/forma/*.glb): cached, cel-shaded, cloned per use.
// Callers keep a procedural fallback, so the game still works if a file is missing.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toonGradient } from './skinning.js';

const loader = new GLTFLoader();
const cache = new Map();

export function loadProp(name) {
  if (!cache.has(name)) {
    cache.set(name, loader.loadAsync(`${import.meta.env.BASE_URL}assets/forma/${name}.glb`).then((g) => {
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        const m = o.material;
        o.material = new THREE.MeshToonMaterial({ color: m.color, gradientMap: toonGradient(), emissive: m.emissive || 0x000000 });
      });
      return g.scene;
    }).catch(() => null));
  }
  return cache.get(name).then((s) => (s ? s.clone(true) : null));
}
