import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { farGeometry, bodyDetail } from '../src/characters/farBody.js';
describe('light body for distant people', () => {
  it('drops most triangles, keeps the outline and swaps back', () => {
    const g = new THREE.SphereGeometry(0.4, 60, 40).toNonIndexed(), n = g.attributes.position.count; g.setAttribute('surface', new THREE.BufferAttribute(new Float32Array(n), 1));
    const f = farGeometry(g); expect(f.attributes.position.count).toBeLessThan(n * 0.5); expect(f.attributes.position.count).toBeGreaterThan(300);
    f.computeBoundingBox(); expect(f.boundingBox.max.y).toBeGreaterThan(0.36);
    const h = { mesh: { isSkinnedMesh: true, geometry: g } }; bodyDetail(h, 20); expect(h.mesh.geometry).toBe(f); bodyDetail(h, 8); expect(h.mesh.geometry).toBe(f); bodyDetail(h, 5); expect(h.mesh.geometry).toBe(g);
  });
});
