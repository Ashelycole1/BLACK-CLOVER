// Renderer, scene, camera, resize and quality presets (PERFORMANCE.md).
// API: new Engine(container); engine.render(); engine.setQuality('low'|'medium'|'high')
import * as THREE from 'three';
import { emit, EVENTS } from './events.js';

export const QUALITY = Object.freeze({
  low: { renderScale: 0.85, shadows: false, particleCap: 150, drawDistance: 130 },
  medium: { renderScale: 1.0, shadows: false, particleCap: 220, drawDistance: 145 },
  high: { renderScale: 1.0, shadows: true, particleCap: 300, drawDistance: 160 },
});
const MAX_INTERNAL = { w: 1280, h: 720 }; // internal resolution cap

export class Engine {
  constructor(container) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.info.autoReset = true;
    this.canvas = this.renderer.domElement;
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.tabIndex = 0;
    container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 320); // far enough for the sky dome + mountains

    this.qualityName = localStorage.getItem('clover.quality') || 'low';
    if (!QUALITY[this.qualityName]) this.qualityName = 'low';
    this.quality = QUALITY[this.qualityName];

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.applyQuality();
  }

  setQuality(name) {
    if (!QUALITY[name]) return;
    this.qualityName = name;
    localStorage.setItem('clover.quality', name);
    this.applyQuality();
    emit(EVENTS.QUALITY_CHANGED, name);
  }

  applyQuality() {
    this.quality = QUALITY[this.qualityName];
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = this.quality.shadows; // off = scenery shadows baked once, see bakeShadows()
    this.renderer.shadowMap.needsUpdate = true;
    // draw distance is enforced by fog (sky/mountains are fog-free backdrops)
    if (this.scene.fog) this.scene.fog.far = this.quality.drawDistance * 0.9;
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    // fit inside 1280x720, then apply render scale; CSS stretches the canvas to the window
    const fit = Math.min(1, MAX_INTERNAL.w / w, MAX_INTERNAL.h / h);
    const s = fit * this.quality.renderScale;
    this.renderer.setSize(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Redraw the static shadow map once (after scenery finishes loading). */
  bakeShadows() { this.renderer.shadowMap.needsUpdate = true; }

  render() {
    const sm = this.renderer.shadowMap;
    if (this.stage) { sm.needsUpdate = true; this.renderer.render(this.stage.hall.scene, this.stage.camera); return; } // the lobby is on screen instead of the arena
    if (!sm.needsUpdate || sm.autoUpdate) { this.renderer.render(this.scene, this.camera); return; }
    // baking: leave characters (and what they hold) out, or their shadows would be frozen into the ground
    const moving = [];
    this.scene.traverse((o) => { if (o.isSkinnedMesh) o.traverse((c) => { if (c.castShadow) { c.castShadow = false; moving.push(c); } }); });
    this.renderer.render(this.scene, this.camera);
    for (const c of moving) c.castShadow = true;
  }

  /**
   * Adaptive quality (PERFORMANCE.md): in 'auto' mode, if the average frame over 2 s is slower than 40 ms,
   * step the render scale down (0.85 -> 0.75 -> 0.65). Never scales back up automatically.
   */
  sample(frameDt) {
    if (!this.auto) return;
    this._age = (this._age || 0) + frameDt;
    if (this._age < 6 || frameDt > 0.25) return; // ignore start-up loading and one-off hitches (asset streaming, tab switches)
    this._acc = (this._acc || 0) + frameDt; this._n = (this._n || 0) + 1;
    if (this._acc < 2) return;
    const avg = this._acc / this._n; this._acc = 0; this._n = 0;
    this._slow = avg > 0.04 ? (this._slow || 0) + 1 : 0;
    if (this._slow >= 2 && this.scaleStep < 2) { // two slow windows in a row (4 s sustained)
      this._slow = 0;
      this.scaleStep++;
      this.quality = { ...this.quality, renderScale: [0.85, 0.75, 0.65][this.scaleStep] };
      this.resize();
      console.info(`[engine] adaptive quality: render scale ${this.quality.renderScale}`);
    }
  }

  /** 'auto' runs the low preset with adaptive render scale. */
  setQualityMode(mode) {
    this.auto = mode === 'auto'; this.scaleStep = 0;
    this.setQuality(this.auto ? 'low' : mode);
  }
}
