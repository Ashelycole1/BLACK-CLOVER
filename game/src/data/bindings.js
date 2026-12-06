// Default keyboard/mouse bindings (KeyboardEvent.code, 'Mouse0..2', 'WheelUp/Down').
// User overrides persist in localStorage 'bindings.v1' (rebind UI arrives in Phase 6).
// Dodge is deliberately NOT on Ctrl: Ctrl+W (dodge while running forward) closes the browser tab.

export const DEFAULT_BINDINGS = Object.freeze({
  jump: ['Space'],
  dodge: ['AltLeft', 'KeyC'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  attack: ['Mouse0', 'KeyJ'],
  antiMagicSlash: ['Mouse2', 'KeyK'],
  cast1: ['Digit1', 'KeyQ'],
  cast2: ['Digit2', 'KeyE'],
  cast3: ['Digit3', 'KeyR'],
  cast4: ['Digit4', 'KeyF'],
  pageNext: ['WheelDown', 'Tab'],
  pagePrev: ['WheelUp'],
  lockOn: ['Mouse1', 'KeyT'],
  transform: ['KeyV'], // Black Asta (gauge full)
  pause: ['Escape', 'KeyP'],
  debug: ['F3'],
});

export const MOVE_KEYS = Object.freeze({
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
});

export const INPUT_TUNING = Object.freeze({
  mouseSensitivity: 0.0022, // radians per pixel
  gamepadLookRate: 3.2, // radians per second at full stick
  stickDeadzone: 0.15,
  invertY: false,
});

const KEY = 'bindings.v1';

export function loadBindings(storage = globalThis.localStorage) {
  try {
    const saved = storage && JSON.parse(storage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') return { ...DEFAULT_BINDINGS, ...saved };
  } catch { /* corrupt data: fall back to defaults (ADR-009) */ }
  return { ...DEFAULT_BINDINGS };
}
