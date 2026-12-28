// Action names + per-tick action state. Gameplay reads ONLY this (ADR-006).
// API: state.down(name), state.pressed(name), state.released(name), state.axis(name) -> {x, y}
// Sources write raw values between beginTick() and commit(); see inputManager.js.

export const BUTTONS = Object.freeze([
  'jump', 'dodge', 'sprint', 'attack', 'cast1', 'cast2', 'cast3', 'cast4',
  'pageNext', 'pagePrev', 'lockOn', 'antiMagicSlash', 'transform', 'interact', 'map', 'pause', 'debug',
]);
export const AXES = Object.freeze(['move', 'look']);

export class ActionState {
  constructor() {
    this._raw = Object.create(null);
    this._down = Object.create(null);
    this._prev = Object.create(null);
    for (const b of BUTTONS) { this._raw[b] = false; this._down[b] = false; this._prev[b] = false; }
    this._axes = Object.create(null);
    for (const a of AXES) this._axes[a] = { x: 0, y: 0 };
    /** Last device that produced input: 'keyboard' | 'gamepad' | 'phone'. Drives on-screen prompts. */
    this.lastDevice = 'keyboard';
  }

  beginTick() {
    for (const b of BUTTONS) this._raw[b] = false;
    for (const a of AXES) { this._axes[a].x = 0; this._axes[a].y = 0; }
  }

  /** Sources call this; multiple sources OR together. */
  setButton(name, isDown) { if (isDown) this._raw[name] = true; }

  /** Sources add into axes; move is clamped to unit length in commit(). */
  addAxis(name, x, y) { const a = this._axes[name]; a.x += x; a.y += y; }

  commit() {
    for (const b of BUTTONS) { this._prev[b] = this._down[b]; this._down[b] = this._raw[b]; }
    const m = this._axes.move;
    const len = Math.hypot(m.x, m.y);
    if (len > 1) { m.x /= len; m.y /= len; }
  }

  down(name) { return this._down[name]; }
  pressed(name) { return this._down[name] && !this._prev[name]; }
  released(name) { return !this._down[name] && this._prev[name]; }
  axis(name) { return this._axes[name]; }

  /** Names of buttons currently held (debug overlay only; allocates). */
  heldList() { return BUTTONS.filter((b) => this._down[b]); }
}
