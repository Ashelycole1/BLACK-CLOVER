// Hemisphere + one directional light (PERFORMANCE.md: max 2 lights). Time-of-day = colour presets only.
import * as THREE from 'three';

export const LIGHT_PRESETS = Object.freeze({
  dusk: { sky: 0xffc59a, ground: 0x3b3550, hemi: 1.6, sun: 0xffb27a, sunI: 2.0, bg: 0xe8a07a, fog: 0xd99a7c },
  day: { sky: 0xcfe8ff, ground: 0x5d6b3c, hemi: 1.8, sun: 0xfff3dc, sunI: 2.2, bg: 0x9fd0f0, fog: 0xb7d9ee },
  night: { sky: 0x5a6aa0, ground: 0x1c1a2a, hemi: 1.25, sun: 0xaec4ff, sunI: 1.1, bg: 0x1a2038, fog: 0x232b4a }, // moonlight, readable
});

export function setupLighting(scene, quality, presetName = 'dusk', sunDir = null) {
  const p = LIGHT_PRESETS[presetName];
  const hemi = new THREE.HemisphereLight(p.sky, p.ground, p.hemi);
  const sun = new THREE.DirectionalLight(p.sun, p.sunI);
  if (sunDir) sun.position.set(sunDir.x * 50, Math.max(25, sunDir.y * 50), sunDir.z * 50); else sun.position.set(-30, 40, 20);
  if (quality.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const s = sun.shadow.camera; s.left = -32; s.right = 32; s.top = 32; s.bottom = -32; s.far = 120;
  }
  scene.add(hemi, sun);
  scene.background = new THREE.Color(p.bg);
  scene.fog = new THREE.Fog(p.fog, 25, quality.drawDistance * 0.9);
  return { hemi, sun };
}
