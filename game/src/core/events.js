// Tiny event bus for cross-system notifications (ADR-008). Not for per-frame data.
// Event names live in EVENTS only; never scatter string literals.

export const EVENTS = Object.freeze({
  PLAYER_STATE: 'player:state', // (newState, oldState)
  PLAYER_JUMP: 'player:jump',
  PLAYER_LAND: 'player:land',
  PLAYER_DODGE: 'player:dodge',
  STAMINA_EMPTY: 'player:staminaEmpty',
  QUALITY_CHANGED: 'engine:quality',
  PLAYER_SWING: 'player:swing', // (comboStep | -1 for the Anti Magic slash)
  PLAYER_SKILL: 'player:skill', // (skillId)
  SKILL_REFUSED: 'player:skillRefused', // (slot)
  BLACK_ASTA: 'player:blackAsta', // (on: boolean)
  PERFECT_DODGE: 'player:perfectDodge',
  PLAYER_DIED: 'player:died',
  ROOT_BROKEN: 'player:rootBroken',
  ENEMY_ATTACK: 'enemy:attack', // (enemy, kind)
  WAVE: 'flow:wave', // (index, banner)
});

const handlers = new Map();

export function on(name, fn) {
  if (!handlers.has(name)) handlers.set(name, new Set());
  handlers.get(name).add(fn);
  return () => handlers.get(name).delete(fn);
}

export function emit(name, a, b, c) {
  const set = handlers.get(name);
  if (set) for (const fn of set) fn(a, b, c);
}
