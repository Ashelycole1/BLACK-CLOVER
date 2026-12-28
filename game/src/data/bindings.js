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
  interact: ['KeyG', 'Enter'], // free roam: beacons and shrines
  map: ['KeyM'],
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

/** Actions the player can rebind, with menu labels. */
export const REBINDABLE = [
  ['attack', 'Demon-Slayer combo'], ['antiMagicSlash', 'Anti Magic slash'], ['dodge', 'Dodge roll'], ['jump', 'Jump'],
  ['sprint', 'Sprint'], ['cast1', 'Skill 1: Bull Thrust'], ['cast2', 'Skill 2: Black Slash'], ['cast3', 'Skill 3: Black Hurricane'],
  ['cast4', 'Skill 4: Black Meteorite'], ['transform', 'Black Asta'], ['lockOn', 'Lock on'], ['interact', 'Interact'], ['map', 'World map'],
];

/** Readable name for a binding code. */
export function keyLabel(code) {
  if (!code) return 'Unbound';
  const names = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift',
    AltLeft: 'Left Alt', AltRight: 'Right Alt', WheelUp: 'Wheel up', WheelDown: 'Wheel down', Tab: 'Tab' };
  return names[code] || code.replace(/^Key/, '').replace(/^Digit/, '');
}

/** Set an action's primary binding (keeps its other bindings) and persist. Never allows Ctrl (Ctrl+W closes the tab). */
export function saveBinding(action, code, storage = globalThis.localStorage) {
  if (/^Control/.test(code) || code === 'Escape' || code === 'F3') return false;
  const b = loadBindings(storage);
  b[action] = [code, ...(b[action] || []).filter((c) => c !== code).slice(1)];
  try { storage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable */ }
  return true;
}

export function resetBindings(storage = globalThis.localStorage) { try { storage.removeItem(KEY); } catch { /* ignore */ } }

export function loadBindings(storage = globalThis.localStorage) {
  try {
    const saved = storage && JSON.parse(storage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') return { ...DEFAULT_BINDINGS, ...saved };
  } catch { /* corrupt data: fall back to defaults (ADR-009) */ }
  return { ...DEFAULT_BINDINGS };
}
