// Pooled VFX (ART_DIRECTION.md): one THREE.Points particle system (1 draw call), slash-trail arcs,
// expanding shockwave rings and filling telegraph decals. No allocations after construction.
import * as THREE from 'three';

const PARTICLE_VS = `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
varying float vAlpha; varying vec3 vColor;
void main() {
  vAlpha = aAlpha; vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (300.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PARTICLE_FS = `
varying float vAlpha; varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
  if (d > 0.25) discard;
  float r = 1.0 - d * 4.0, star = max(0.0, 1.0 - abs(c.x) * 14.0) * r + max(0.0, 1.0 - abs(c.y) * 14.0) * r;
  gl_FragColor = vec4(mix(vColor, vec3(1.0), r * r * r * 0.7), vAlpha * (r * r * 0.85 + star * 0.35)); // hot core, coloured fringe, faint glint
}`;

const _c = new THREE.Color();

export class Vfx {
  constructor(scene, particleCap = 300, floor = () => 0) {
    this.scene = scene; this.floor = floor; this.fx = null; // fx = AnimeFx (set by main): shockwaves are drawn there
    // ---- particles ----
    const n = this.cap = particleCap;
    this.p = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), vx: new Float32Array(n),
      vy: new Float32Array(n), vz: new Float32Array(n), life: new Float32Array(n), max: new Float32Array(n),
      size: new Float32Array(n), grav: new Float32Array(n) };
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    this.aAlpha = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    this.aColor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('aSize', this.aSize);
    g.setAttribute('aAlpha', this.aAlpha); g.setAttribute('aColor', this.aColor);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VS, fragmentShader: PARTICLE_FS, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.cursor = 0;
    this.alive = 0;

    // ---- slash trails (partial rings) ----
    this.trails = [];
    const trailGeo = new THREE.RingGeometry(0.55, 1, 20, 1, -1.3, 2.6);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.visible = false; m.userData.t = 0; scene.add(m); this.trails.push(m);
    }
    // ---- shockwave rings ----
    this.rings = [];
    const ringGeo = new THREE.RingGeometry(0.8, 1, 32);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false; m.userData.t = 0; scene.add(m); this.rings.push(m);
    }
    // ---- telegraph decals (magenta, fill shows time to impact) ----
    this.decals = [];
    const discGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    const edgeGeo = new THREE.RingGeometry(0.93, 1, 28).rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const grp = new THREE.Group();
      const fill = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: 0xff2e93, transparent: true, opacity: 0.35, depthWrite: false }));
      const edge = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({ color: 0xff2e93, transparent: true, opacity: 0.9, depthWrite: false }));
      grp.add(fill, edge); grp.visible = false; grp.userData = { fill, t: 0, dur: 1, owner: null };
      scene.add(grp); this.decals.push(grp);
    }
  }

  /** Spawn `count` particles at (x,y,z). */
  burst(x, y, z, count, color, speed = 4, life = 0.5, size = 0.25, gravity = 6, up = 1.5) {
    _c.setHex(color);
    const p = this.p;
    for (let k = 0; k < count; k++) {
      const i = this.cursor; this.cursor = (this.cursor + 1) % this.cap;
      const a = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, s = speed * (0.4 + Math.random() * 0.6);
      const r = Math.sqrt(1 - e * e);
      p.x[i] = x; p.y[i] = y; p.z[i] = z;
      p.vx[i] = Math.cos(a) * r * s; p.vy[i] = e * s + up; p.vz[i] = Math.sin(a) * r * s;
      p.life[i] = p.max[i] = life * (0.6 + Math.random() * 0.4);
      p.size[i] = size * (0.6 + Math.random() * 0.8); p.grav[i] = gravity;
      this.aColor.array[i * 3] = _c.r; this.aColor.array[i * 3 + 1] = _c.g; this.aColor.array[i * 3 + 2] = _c.b;
    }
    this.aColor.needsUpdate = true;
  }

  /**
   * Slash arc around (x,y,z) centred on the facing direction `yaw`.
   * vertical = false: flat horizontal sweep; true: overhead arc in the vertical plane.
   * (The ring arc points along +X in the XY plane; Ry(yaw - PI/2) turns +X to the facing.)
   */
  trail(x, y, z, yaw, radius, color, vertical = false, life = 0.16) {
    const m = this.trails.find((t) => !t.visible) || this.trails[0];
    m.position.set(x, y, z);
    m.rotation.set(vertical ? 0 : -Math.PI / 2, yaw - Math.PI / 2, 0, 'YXZ');
    m.scale.setScalar(radius);
    m.material.color.setHex(color);
    m.material.blending = color === 0x000000 || color < 0x333333 ? THREE.NormalBlending : THREE.AdditiveBlending;
    m.userData.t = life; m.userData.life = life; m.visible = true;
  }

  ring(x, z, radius, color, life = 0.35, y = null) {
    if (this.fx) { this.fx.spell.wave(x, z, radius * 1.1, color, life * 1.35, y === null ? null : this.floor(x, z) + y); return; }
    y = this.floor(x, z) + (y ?? 0.05);
    const m = this.rings.find((r) => !r.visible) || this.rings[0];
    m.position.set(x, y, z); m.material.color.setHex(color);
    m.userData.t = life; m.userData.life = life; m.userData.r = radius; m.visible = true; m.scale.setScalar(0.1);
  }

  /** Telegraph circle on the ground. Returns the decal so the owner can move/cancel it. */
  telegraph(x, z, radius, duration, owner) {
    const d = this.decals.find((g) => !g.visible) || this.decals[0];
    d.position.set(x, this.floor(x, z) + 0.05, z); d.scale.setScalar(radius);
    d.userData.t = 0; d.userData.dur = duration; d.userData.owner = owner; d.visible = true;
    d.userData.fill.scale.setScalar(0.01);
    return d;
  }

  /** Line telegraph = a stretched decal from (x,z) along yaw. */
  telegraphLine(x, z, yaw, length, width, duration, owner) {
    const d = this.telegraph(x + Math.sin(yaw) * length / 2, z + Math.cos(yaw) * length / 2, 1, duration, owner);
    d.scale.set(width / 2, 1, length / 2); d.rotation.y = yaw;
    return d;
  }

  cancelTelegraphs(owner) { for (const d of this.decals) if (d.userData.owner === owner) d.visible = false; }

  update(dt) {
    const p = this.p, pos = this.aPos.array, sz = this.aSize.array, al = this.aAlpha.array;
    for (let i = 0; i < this.cap; i++) {
      if (p.life[i] <= 0) { if (al[i] !== 0) al[i] = 0; continue; }
      p.life[i] -= dt;
      p.vy[i] -= p.grav[i] * dt;
      p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt; p.z[i] += p.vz[i] * dt;
      const low = p.grav[i] > 0 ? this.floor(p.x[i], p.z[i]) + 0.02 : -99; if (p.y[i] < low) { p.y[i] = low; p.vy[i] *= -0.3; }
      pos[i * 3] = p.x[i]; pos[i * 3 + 1] = p.y[i]; pos[i * 3 + 2] = p.z[i];
      const u = Math.max(0, p.life[i] / p.max[i]);
      al[i] = u; sz[i] = p.size[i] * (0.5 + u * 0.5);
    }
    this.aPos.needsUpdate = true; this.aSize.needsUpdate = true; this.aAlpha.needsUpdate = true;

    for (const m of this.trails) {
      if (!m.visible) continue;
      m.userData.t -= dt;
      const u = m.userData.t / m.userData.life;
      m.material.opacity = Math.max(0, u);
      if (u <= 0) m.visible = false;
    }
    for (const m of this.rings) {
      if (!m.visible) continue;
      m.userData.t -= dt;
      const u = 1 - m.userData.t / m.userData.life;
      m.scale.setScalar(Math.max(0.1, m.userData.r * u));
      m.material.opacity = Math.max(0, 1 - u);
      if (u >= 1) m.visible = false;
    }
    for (const d of this.decals) {
      if (!d.visible) continue;
      d.userData.t += dt;
      const u = Math.min(1, d.userData.t / d.userData.dur);
      d.userData.fill.scale.setScalar(Math.max(0.01, u));
      if (d.userData.t >= d.userData.dur + 0.05) { d.visible = false; d.rotation.y = 0; }
    }
  }
}
