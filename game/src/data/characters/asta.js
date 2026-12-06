// Asta tunables (COMBAT_AND_BALANCE.md). No mana: canon. Numbers only, no logic.

export const ASTA = Object.freeze({
  id: 'asta',
  name: 'Asta',
  squad: 'Black Bull',
  maxHp: 120,

  body: { radius: 0.4, height: 1.55, stepUp: 0.5 }, // canon: 155 cm

  move: {
    walkSpeed: 5.0,
    sprintSpeed: 8.0,
    accel: 45, // m/s^2 on ground
    decel: 38,
    airControl: 0.35, // fraction of ground accel while airborne
    turnRate: 14, // 1/s facing smoothing
    actionMoveScale: 0.25, // speed multiplier while attacking/casting
  },

  jump: {
    velocity: 8.2,
    gravity: 24,
    fallGravityScale: 1.45, // snappier fall
    releaseCut: 0.5, // early release keeps this fraction of upward velocity
    coyoteTime: 0.1,
    bufferTime: 0.12,
    maxFallSpeed: 30,
  },

  dodge: {
    distance: 4.6,
    duration: 0.36,
    iframeStart: 0.03,
    iframeEnd: 0.33, // 300 ms of i-frames
    recovery: 0.15,
    staminaCost: 25,
  },

  stamina: {
    max: 100,
    regen: 30,
    regenDelay: 0.6,
    sprintDrain: 12,
    exhaustedUntil: 20, // after hitting 0, sprint stays locked until stamina recovers to this
  },

  // placeholder timings until Phase 3/4 give real attacks and skills
  attack: { duration: 0.38 },
  cast: { duration: 0.3 },
  hurt: { duration: 0.35 },

  inputBuffer: 0.13, // seconds a pressed attack/dodge/jump waits for the current action to end
});
