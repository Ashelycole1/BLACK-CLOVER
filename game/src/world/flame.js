// Living campfire flame: two crossed cards per fire, all fires of a place in one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fxMaterial } from '../fx/glsl.js';
import { windTime } from './ambience.js';

let mat = null;
const flameMaterial = () => {
  if (mat) return mat;
  mat = fxMaterial(`void main() { float y = vUv.y, x = (vUv.x - 0.5) * 2.0, n = fbm(vec2(x * 1.7 + vP.x * 3.0, y * 2.1 - uTime * 1.9)); x += (n - 0.5) * y * 1.5;
    float body = 1.0 - smoothstep(0.0, 0.16, abs(x) - (0.62 * (1.0 - y) * smoothstep(0.0, 0.14, y + 0.05)) + (n - 0.42) * 0.35 * y), hot = smoothstep(0.75, 0.0, y + abs(x) * 0.9);
    vec3 c = mix(vec3(0.86, 0.17, 0.03), vec3(1.0, 0.62, 0.13), hot); c = mix(c, vec3(1.0, 0.93, 0.66), hot * hot * 0.85); body *= smoothstep(1.0, 0.75, y); gl_FragColor = vec4(c * body, body * 0.7); }`);
  mat.uniforms.uTime = windTime; return mat;
};

/** fires: [[x, z], ...] in the parent's coordinates. */
export function addFlames(parent, fires) {
  if (!fires?.length) return;
  const m = new THREE.Mesh(mergeGeometries(fires.flatMap(([x, z]) => [0.4, 1.97].map((a) => new THREE.PlaneGeometry(1.25, 1.7).translate(0, 0.95, 0).rotateY(a).translate(x, 0, z)))), flameMaterial());
  m.renderOrder = 3; parent.add(m);
}
