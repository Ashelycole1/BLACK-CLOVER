// F3 debug overlay: fps, frame ms, draw calls, triangles, player state, held actions.
// DOM text is refreshed 4x per second to avoid layout work every frame.

export class DebugOverlay {
  constructor(renderer) {
    this.renderer = renderer;
    this.el = document.createElement('pre');
    this.el.className = 'debug-overlay';
    this.el.hidden = localStorage.getItem('clover.debug') !== 'on';
    document.body.appendChild(this.el);
    this.frames = 0; this.acc = 0; this.worst = 0;
    this.fps = 0; this.ms = 0; this.worstMs = 0;
    this.lines = () => [];
  }

  toggle() {
    this.el.hidden = !this.el.hidden;
    localStorage.setItem('clover.debug', this.el.hidden ? 'off' : 'on');
  }

  /** Call once per rendered frame, after renderer.render(). */
  frame(frameDt) {
    this.frames++; this.acc += frameDt;
    if (frameDt > this.worst) this.worst = frameDt;
    if (this.acc < 0.25) return;
    this.fps = this.frames / this.acc;
    this.ms = (this.acc / this.frames) * 1000;
    this.worstMs = this.worst * 1000;
    this.frames = 0; this.acc = 0; this.worst = 0;
    if (this.el.hidden) return;
    const info = this.renderer.info;
    const size = this.renderer.domElement;
    this.el.textContent = [
      `FPS ${this.fps.toFixed(0)}   ${this.ms.toFixed(1)} ms (worst ${this.worstMs.toFixed(1)})`,
      `draw calls ${info.render.calls}   tris ${info.render.triangles}`,
      `geometries ${info.memory.geometries}   textures ${info.memory.textures}`,
      `internal ${size.width}x${size.height}`,
      ...this.lines(),
    ].join('\n');
  }
}
