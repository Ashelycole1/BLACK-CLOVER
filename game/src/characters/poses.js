// Keyframed action poses for the procedural animator. Each pose = { bone: [x, y, z] } (radians, additive
// on the bind pose). Keys = [[t (0..1 of the action), pose], ...]. Conventions: see rig.js.
// Tuned by eye in the Character Codex (codex.html).

const P = (o) => o;
const REST = P({});

// Asta's Demon-Slayer combo (heavy, wide arcs), skills and generic mage casts.
export const ACTIONS = {
  attack1: [ // horizontal slash, right to left
    [0, REST],
    [0.3, P({ spine: [0, -0.7, 0], chest: [0, -0.3, 0], upperArmR: [-1.1, 0, -1.4], foreArmR: [-0.5, 0, 0], handR: [-0.6, 0, 0], upperArmL: [-0.4, 0, 0.5] })],
    [0.55, P({ spine: [0.1, 0.8, 0], chest: [0, 0.35, 0], upperArmR: [-1.5, 0, 0.7], foreArmR: [-0.1, 0, 0], handR: [-1.2, 0, 0], upperArmL: [0.3, 0, 0.6], thighR: [0.3, 0, 0], thighL: [-0.4, 0, 0], shinL: [0.3, 0, 0] })],
    [1, REST],
  ],
  attack2: [ // backhand, left to right
    [0, REST],
    [0.3, P({ spine: [0, 0.7, 0], chest: [0, 0.3, 0], upperArmR: [-1.3, 0, 0.6], foreArmR: [-1.2, 0, 0], handR: [-0.8, 0, 0] })],
    [0.55, P({ spine: [0.1, -0.8, 0], chest: [0, -0.35, 0], upperArmR: [-1.4, 0, -1.3], foreArmR: [-0.2, 0, 0], handR: [-1.3, 0, 0], thighL: [0.3, 0, 0], thighR: [-0.4, 0, 0], shinR: [0.3, 0, 0] })],
    [1, REST],
  ],
  attack3: [ // two-handed overhead smash (finisher)
    [0, REST],
    [0.4, P({ spine: [-0.35, 0, 0], chest: [-0.15, 0, 0], upperArmR: [-2.9, 0, 0.15], upperArmL: [-2.9, 0, -0.15], foreArmR: [-0.4, 0, 0], foreArmL: [-0.4, 0, 0], handR: [0.4, 0, 0] })],
    [0.6, P({ spine: [0.55, 0, 0], chest: [0.2, 0, 0], upperArmR: [-1.0, 0, 0.25], upperArmL: [-1.0, 0, -0.25], foreArmR: [-0.1, 0, 0], foreArmL: [-0.1, 0, 0], handR: [-1.2, 0, 0], thighL: [-0.8, 0, 0], shinL: [0.6, 0, 0], thighR: [0.45, 0, 0], shinR: [0.2, 0, 0] })],
    [1, REST],
  ],
  slash: [ // Anti Magic slash: fast flat cut
    [0, P({ spine: [0, -0.5, 0], upperArmR: [-1.2, 0, -1.2], handR: [-0.8, 0, 0] })],
    [0.45, P({ spine: [0, 0.9, 0], upperArmR: [-1.5, 0, 0.9], handR: [-1.4, 0, 0], thighL: [-0.3, 0, 0], thighR: [0.3, 0, 0] })],
    [1, REST],
  ],
  thrust: [ // Bull Thrust: sword straight ahead, body low
    [0, P({ spine: [0.2, -0.4, 0], upperArmR: [-0.6, 0, -0.3], foreArmR: [-1.6, 0, 0] })],
    [0.25, P({ spine: [0.45, 0.2, 0], upperArmR: [-1.55, 0, 0.1], foreArmR: [0, 0, 0], handR: [-1.5, 0, 0], upperArmL: [0.5, 0, 0.4], thighL: [-0.9, 0, 0], shinL: [0.5, 0, 0], thighR: [0.6, 0, 0], shinR: [0.4, 0, 0] })],
    [0.85, P({ spine: [0.45, 0.2, 0], upperArmR: [-1.55, 0, 0.1], handR: [-1.5, 0, 0], thighL: [-0.9, 0, 0], shinL: [0.5, 0, 0], thighR: [0.6, 0, 0] })],
    [1, REST],
  ],
  hurricane: [ // Black Hurricane: arms out, the body spin is applied separately
    [0, P({ upperArmR: [-1.5, 0, -1.2], handR: [-1.5, 0, 0], upperArmL: [0, 0, 1.0], thighL: [-0.3, 0, 0], thighR: [-0.3, 0, 0], shinL: [0.5, 0, 0], shinR: [0.5, 0, 0] })],
    [0.85, P({ upperArmR: [-1.5, 0, -1.2], handR: [-1.5, 0, 0], upperArmL: [0, 0, 1.0], thighL: [-0.3, 0, 0], thighR: [-0.3, 0, 0], shinL: [0.5, 0, 0], shinR: [0.5, 0, 0] })],
    [1, REST],
  ],
  meteorite: [ // Black Meteorite: leap with the sword raised, then smash
    [0, P({ thighL: [-1.2, 0, 0], shinL: [1.6, 0, 0], thighR: [-0.4, 0, 0], shinR: [1.0, 0, 0], upperArmR: [-3.0, 0, 0], upperArmL: [-3.0, 0, 0], foreArmR: [-0.6, 0, 0], foreArmL: [-0.6, 0, 0], spine: [-0.3, 0, 0] })],
    [0.65, P({ thighL: [-1.2, 0, 0], shinL: [1.6, 0, 0], upperArmR: [-3.0, 0, 0], upperArmL: [-3.0, 0, 0], foreArmR: [-0.6, 0, 0], foreArmL: [-0.6, 0, 0], spine: [-0.3, 0, 0] })],
    [0.78, P({ spine: [0.7, 0, 0], upperArmR: [-0.8, 0, 0.2], upperArmL: [-0.8, 0, -0.2], handR: [-1.3, 0, 0], thighL: [-1.0, 0, 0], shinL: [1.2, 0, 0], thighR: [0.2, 0, 0], shinR: [1.4, 0, 0] })],
    [1, REST],
  ],
  cast: [ // mage spell cast: left palm forward
    [0, REST],
    [0.35, P({ upperArmL: [-1.5, 0, 0.1], foreArmL: [-0.1, 0, 0], upperArmR: [-0.6, 0, -0.2], foreArmR: [-1.2, 0, 0], spine: [0, 0.3, 0] })],
    [0.75, P({ upperArmL: [-1.5, 0, 0.1], upperArmR: [-0.6, 0, -0.2], foreArmR: [-1.2, 0, 0], spine: [0, 0.3, 0] })],
    [1, REST],
  ],
  enemySwing: [ // thug overhead punch / club
    [0, REST],
    [0.55, P({ spine: [-0.25, -0.4, 0], upperArmR: [-2.6, 0, -0.3], foreArmR: [-1.0, 0, 0] })],
    [0.75, P({ spine: [0.45, 0.3, 0], upperArmR: [-1.1, 0, 0.2], foreArmR: [-0.1, 0, 0], thighR: [-0.5, 0, 0], shinR: [0.4, 0, 0] })],
    [1, REST],
  ],
  cower: (() => { // villagers sheltering: crouched, head down, arms over the head
    const pose = P({ thighL: [-1.25, 0, 0.15], thighR: [-1.25, 0, -0.15], shinL: [1.9, 0, 0], shinR: [1.9, 0, 0], spine: [0.75, 0, 0], chest: [0.3, 0, 0],
      neck: [0.5, 0, 0], upperArmL: [-2.5, 0, 0.35], upperArmR: [-2.5, 0, -0.35], foreArmL: [-1.7, 0, 0], foreArmR: [-1.7, 0, 0] });
    return [[0, pose], [1, pose]];
  })(),
  hurt: [
    [0, P({ spine: [-0.45, 0, 0.1], chest: [-0.2, 0, 0], neck: [-0.3, 0, 0], upperArmL: [-0.4, 0, 0.6], upperArmR: [-0.4, 0, -0.6] })],
    [1, REST],
  ],
};

// Locomotion stances
export const STANCES = {
  // idle with the greatsword resting on the right shoulder
  swordIdle: P({ upperArmR: [-0.5, 0, -0.35], foreArmR: [-2.2, 0, 0], handR: [0.2, 0, 0.4], upperArmL: [0, 0, 0.12] }),
  // running: sword trailing low behind
  swordRun: P({ upperArmR: [0.35, 0, -0.25], foreArmR: [-0.3, 0, 0], handR: [0.9, 0, 0] }),
  air: P({ thighL: [-0.7, 0, 0], shinL: [1.1, 0, 0], thighR: [-0.2, 0, 0], shinR: [0.6, 0, 0], upperArmL: [-0.3, 0, 0.7], upperArmR: [-0.3, 0, -0.7] }),
  tuck: P({ thighL: [-1.6, 0, 0], thighR: [-1.6, 0, 0], shinL: [2.1, 0, 0], shinR: [2.1, 0, 0], spine: [0.8, 0, 0], chest: [0.4, 0, 0], neck: [0.5, 0, 0], upperArmL: [-1.0, 0, 0.3], upperArmR: [-1.0, 0, -0.3], foreArmL: [-1.2, 0, 0], foreArmR: [-1.2, 0, 0] }),
  guard: P({ upperArmR: [-0.9, 0, -0.2], foreArmR: [-1.0, 0, 0], upperArmL: [-0.8, 0, 0.3], foreArmL: [-1.2, 0, 0], spine: [0.15, 0, 0] }),
};
