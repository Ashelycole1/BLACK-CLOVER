// Soft contact shadows under every character: one instanced draw call. (Buildings use the baked shadow map instead.)
import * as THREE from 'three';

const _m = new THREE.Matrix4();

export class BlobShadows {
  constructor(scene, max = 32) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.45, 'rgba(0,0,0,0.75)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x0c0a18, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), max);
    this.max = max; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh);
  }

  begin() { this.n = 0; }

  /** root = character root group; shrinks as they leave the ground. */
  add(root, size = 1.15, ground = 0) {
    if (this.n >= this.max || !root.visible) return;
    const p = root.position, k = size * Math.max(0.35, 1 - Math.max(0, p.y - ground) * 0.22);
    _m.makeScale(k, 1, k).setPosition(p.x, ground + 0.035, p.z);
    this.mesh.setMatrixAt(this.n++, _m);
  }

  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; }
}
