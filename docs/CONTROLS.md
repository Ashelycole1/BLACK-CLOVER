# Controls

All controls map to **actions**. Sources (keyboard/mouse, gamepad, phone) only produce actions.

## Actions
| Action | Type | Keyboard + Mouse | Phone remote | Gamepad |
|--------|------|------------------|--------------|---------|
| move | axis2 | W A S D | virtual stick (left thumb) | left stick |
| look | axis2 | mouse (pointer lock) | tilt / gyro (aim assist optional) | right stick |
| jump | button | Space | A | A |
| dodge | button | Left Alt or C (never Ctrl: Ctrl+W closes the tab) | B | B |
| sprint | hold | Shift | stick pushed fully | L3 |
| attack | button | Left click or J | swing gesture or button X | X |
| cast1..cast4 | button | 1 2 3 4 (or Q E R F): Asta's skills / mage spells | four on-screen buttons | Y, RB, LB, RT |
| pageNext / pagePrev | button | Mouse wheel / Tab (Asta: swap sword) | bumper buttons | D-pad |
| lockOn | toggle | Middle mouse or T | tap target button | R3 |
| antiMagicSlash | button | Right click or K | flick gesture or button | LT |
| transform | button | V (Black Asta, full gauge) | button | Back/Select |
| pause | button | Esc | menu button | Start |
| debug | toggle | F3 | none | none |

Defaults live in `game/src/data/bindings.js`. Rebinding: store bindings in `localStorage` (`bindings.v1`). Phase 6 adds a rebind screen.
`?nolock` in the URL lets you play keyboard-only without pointer lock (trackpads, automated checks).

## Input manager rules
- Each source exposes `poll(state)` filling a shared `ActionState`.
- Buttons expose `down`, `pressed` (this frame), `released`.
- Axes are normalized to [-1, 1] with radial deadzone 0.15.
- Last-used device wins for the on-screen prompts (keyboard icons vs. phone icons).

## Phone remote design (better than "tilt only")
Tilt-only steering is hard for a 3D action game, so the phone is a **hybrid controller**:
- Landscape layout. Left: virtual stick. Right: 4 spell buttons + attack + dodge.
- Gyro: optional fine aim / camera nudge (toggle in phone UI), not required to play.
- Swing gesture: fast acceleration spike on `devicemotion` triggers `attack`.
- Haptics: `navigator.vibrate` for rumble on hit/cast (Android; iOS Safari does not support it).
- Calibrate button re-centers gyro.

## Open world
| Action | Keyboard | Gamepad |
|--------|----------|---------|
| Interact (beacon, shrine) | G or Enter | D-pad down |
| World map and fast travel | M | D-pad up |

Every bound action must also be listed in `BUTTONS` (`core/input/actions.js`); a unit test checks this.
