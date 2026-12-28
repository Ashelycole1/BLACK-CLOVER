// Shared shader pieces for the effect layer. INK blending: colour is premultiplied, so one draw can hold dark ink and bright light.
import * as THREE from 'three';
export const NOISE = `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return ns(p) * 0.6 + ns(p * 2.3 + 7.1) * 0.28 + ns(p * 5.1 + 3.3) * 0.12; }`;
export const INK = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const fxTime = { value: 0 };
const VS = 'varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** Camera-facing quad; scale comes from the object, rotation from uSpin. */
export const BILLBOARD = 'uniform float uSpin; varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; float c = cos(uSpin), s = sin(uSpin), k = length(modelMatrix[0].xyz); vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += mat2(c, s, -s, c) * position.xy * k; mv.z += k * 0.12; gl_Position = projectionMatrix * mv; }';
export function fxMaterial(fragment, uniforms = {}, { vs = VS, ...opts } = {}) {
  const u = { uTime: fxTime, uU: { value: 0 }, uSeed: { value: 0 }, uSpin: { value: 0 }, uHot: { value: new THREE.Color(0xe6ff9a) }, uInk: { value: new THREE.Color(0x0b0a18) } };
  for (const k in uniforms) u[k] = { value: uniforms[k] };
  return new THREE.ShaderMaterial({ ...INK, ...opts, uniforms: u, vertexShader: vs, fragmentShader: `uniform float uTime, uU, uSeed; uniform vec3 uHot, uInk; varying vec2 vUv; varying vec3 vP;${NOISE}\n${fragment}` });
}
