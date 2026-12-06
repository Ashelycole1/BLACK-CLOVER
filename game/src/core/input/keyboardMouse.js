// Keyboard + mouse source with pointer lock. Produces actions only (never read by gameplay).
// Presses that start and end between two polls are latched so quick taps are never lost.
import { loadBindings, MOVE_KEYS, INPUT_TUNING } from '../../data/bindings.js';
import { settings } from '../settings.js';

const BLOCK_DEFAULT = new Set(['Space', 'Tab', 'AltLeft', 'AltRight', 'F3', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export class KeyboardMouseSource {
  device = 'keyboard';

  constructor(canvas) {
    this.canvas = canvas;
    this.bindings = loadBindings();
    this.held = new Set();
    this.latched = new Set(); // went down since last poll
    this.dx = 0; this.dy = 0;
    this.active = false; // produced input since last poll
    this.locked = false;

    this._onKeyDown = (e) => {
      if (BLOCK_DEFAULT.has(e.code)) e.preventDefault();
      if (!e.repeat) this._press(e.code);
    };
    this._onKeyUp = (e) => { this.held.delete(e.code); };
    this._onMouseDown = (e) => {
      if (!this.locked) return; // first click only grabs the pointer
      this._press('Mouse' + e.button);
    };
    this._onMouseUp = (e) => this.held.delete('Mouse' + e.button);
    this._onMouseMove = (e) => {
      if (!this.locked) return;
      this.dx += e.movementX; this.dy += e.movementY; this.active = true;
    };
    this._onWheel = (e) => { if (this.locked) this.latched.add(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); };
    this._onBlur = () => this.held.clear();
    this._onLockChange = () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.held.clear();
    };
    this._onCanvasClick = () => { if (!this.locked) this.requestLock(); };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('pointerlockchange', this._onLockChange);
    canvas.addEventListener('click', this._onCanvasClick);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  requestLock() {
    const p = this.canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {}); // user gesture missing or denied: ignore
  }

  _press(code) { this.held.add(code); this.latched.add(code); this.active = true; }

  _any(codes) {
    for (let i = 0; i < codes.length; i++) {
      if (this.held.has(codes[i]) || this.latched.has(codes[i])) return true;
    }
    return false;
  }

  poll(state) {
    for (const action in this.bindings) state.setButton(action, this._any(this.bindings[action]));
    const x = (this._any(MOVE_KEYS.right) ? 1 : 0) - (this._any(MOVE_KEYS.left) ? 1 : 0);
    const y = (this._any(MOVE_KEYS.up) ? 1 : 0) - (this._any(MOVE_KEYS.down) ? 1 : 0);
    if (x || y) { state.addAxis('move', x, y); this.active = true; }
    const s = INPUT_TUNING.mouseSensitivity * settings.get('mouseSensitivity');
    state.addAxis('look', this.dx * s, this.dy * s * (settings.get('invertY') ? -1 : 1));
    this.dx = 0; this.dy = 0;
    this.latched.clear();
    const used = this.active; this.active = false;
    return used;
  }
}
