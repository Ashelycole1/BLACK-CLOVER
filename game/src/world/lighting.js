// Hemisphere + one directional light (PERFORMANCE.md: max 2 lights). Time-of-day = colour presets only.
import * as THREE from 'three';

export const LIGHT_PRESETS = Object.freeze({
  // warm key light against a cool fill, so forms read in 3D
  dusk: { sky: 0xb4b2ea, ground: 0x6d5147, hemi: 1.55, sun: 0xffbd7d, sunI: 3.0, bg: 0xf2b58c, fog: 0xd6a294 },
  day: { sky: 0xcfe8ff, ground: 0x5d6b3c, hemi: 1.6, sun: 0xfff0d0, sunI: 3.0, bg: 0x9fd0f0, fog: 0xb3cde2 },
  night: { sky: 0x5a6aa0, ground: 0x1c1a2a, hemi: 1.7, sun: 0xa9c6ff, sunI: 2.0, bg: 0x1a2038, fog: 0x39406f }, // moonlight, readable
});

/** three.js mixes fog in after the sRGB conversion, so the fog colour must already be display-encoded to match the sky. */
const displayColor = (hex) => new THREE.Color(hex).convertLinearToSRGB();

export function setupLighting(scene, quality, presetName = 'dusk', sunDir = null) {
  const p = LIGHT_PRESETS[presetName];
  const hemi = new THREE.HemisphereLight(p.sky, p.ground, p.hemi);
  const sun = new THREE.DirectionalLight(p.sun, p.sunI);
  if (sunDir) sun.position.set(sunDir.x * 50, Math.max(25, sunDir.y * 50), sunDir.z * 50); else sun.position.set(-30, 40, 20);
  if (sunDir) { // one shadow map. Low/medium bake it once after loading (main.js), high refreshes it every frame.
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0006;
    const s = sun.shadow.camera; s.left = -43; s.right = 43; s.top = 34; s.bottom = -34; s.near = 1; s.far = 130;
  }
  scene.add(hemi, sun, sun.target);
  scene.background = new THREE.Color(p.bg);
  scene.fog = new THREE.Fog(displayColor(p.fog), 28, quality.drawDistance * 0.9);
  const base = sun.position.clone();
  /** Keep the shadow map around (x, z). Returns true when it moved and needs a new bake. */
  const follow = (x, z) => { if (Math.hypot(x - sun.target.position.x, z - sun.target.position.z) < 20) return false; const gx = Math.round(x / 4) * 4, gz = Math.round(z / 4) * 4; sun.target.position.set(gx, 0, gz); sun.position.set(base.x + gx, base.y, base.z + gz); return true; };
  return { hemi, sun, follow };
}
