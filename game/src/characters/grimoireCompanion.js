// Floating grimoire (canon: grimoires hover beside their owners). Follows a character's left shoulder, bobs,
// and spins up with a magic circle when a skill is used. Model: Forma-built five-leaf grimoire.
import * as THREE from 'three';
import { loadProp } from './propModels.js';
import { damp } from '../util/math.js';

const _want = new THREE.Vector3();

export class GrimoireCompanion {
  constructor(scene, fx) {
    this.fx = fx; this.target = null; this.t = 0; this.spin = 0;
    this.root = new THREE.Group(); this.root.visible = false;
    scene.add(this.root);
    loadProp('grimoire').then((m) => {
      if (!m) return;
      m.rotation.x = -Math.PI / 2 + 0.35; // stand the book up, tilted toward the camera
      m.scale.setScalar(1.6);
      this.root.add(m); this.root.visible = true;
    });
  }

  /** Follow a character root; snaps into place only when the target changes (safe to call every frame). */
  follow(root) {
    if (root === this.target) return;
    this.target = root;
    if (root) this.root.position.set(root.position.x, root.position.y + 1.55, root.position.z);
  }

  /** Skill used: quick spin + a small grimoire circle. */
  pulse() {
    this.spin = 1;
    const p = this.root.position;
    this.fx?.magicCircle(p.x, p.y, p.z, 0.45, '#e8ffe8', 0.6, false, this.target?.rotation.y || 0);
  }

  update(dt) {
    const r = this.target;
    if (!r || !this.root.children.length) return;
    this.t += dt;
    const yaw = r.rotation.y, side = 0.75, back = 0.3; // front-left of the shoulder: visible from the chase camera
    _want.set(r.position.x + Math.cos(yaw) * side + Math.sin(yaw) * back, r.position.y + 1.55 + Math.sin(this.t * 2.2) * 0.07,
      r.position.z - Math.sin(yaw) * side + Math.cos(yaw) * back);
    this.root.position.lerp(_want, damp(6, dt));
    this.spin = Math.max(0, this.spin - dt * 1.6);
    this.root.rotation.y = yaw + Math.sin(this.t * 0.9) * 0.25 + this.spin * Math.PI * 4;
  }
}
