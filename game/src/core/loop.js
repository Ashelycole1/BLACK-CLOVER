// Fixed-timestep loop (ADR-004): update at 60 Hz, render every animation frame with alpha for interpolation.
// Pauses while the tab is hidden and never tries to "catch up" more than MAX_STEPS.

export const FIXED_DT = 1 / 60;
const MAX_FRAME = 0.25; // seconds; longer hitches are dropped
const MAX_STEPS = 5;

/**
 * Pure accumulator step (unit-tested). Returns how many fixed updates to run and the new accumulator.
 * Writes into `out` to avoid allocations: out.steps, out.acc, out.alpha.
 */
export function stepAccumulator(acc, frameDt, out, dt = FIXED_DT, maxSteps = MAX_STEPS) {
  acc += Math.min(Math.max(frameDt, 0), MAX_FRAME);
  let steps = 0;
  while (acc >= dt && steps < maxSteps) { acc -= dt; steps++; }
  if (steps === maxSteps && acc >= dt) acc = acc % dt; // drop backlog (spiral-of-death guard)
  out.steps = steps; out.acc = acc; out.alpha = acc / dt;
  return out;
}

export class Loop {
  /** @param {{update(dt:number):void, render(alpha:number, frameDt:number):void}} handlers */
  constructor(handlers) {
    this.h = handlers;
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this._r = { steps: 0, acc: 0, alpha: 0 };
    this._frame = (t) => this._tick(t);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop(); else this.start();
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    requestAnimationFrame(this._frame);
  }

  stop() { this.running = false; }

  _tick(now) {
    if (!this.running) return;
    const frameDt = (now - this.last) / 1000;
    this.last = now;
    const r = stepAccumulator(this.acc, frameDt, this._r);
    this.acc = r.acc;
    for (let i = 0; i < r.steps; i++) this.h.update(FIXED_DT);
    this.h.render(r.alpha, frameDt);
    requestAnimationFrame(this._frame);
  }
}
