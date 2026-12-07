# Build Plan

Work top to bottom. Tick boxes as you finish. Each phase ends with a **verify** step; do not
skip it. Performance budget: `docs/PERFORMANCE.md`. Design: `docs/GAME_DESIGN.md`.

---
## Phase 0: Scaffold (done)
- [x] Monorepo with `game/` and `remote/` workspaces, docs, CLAUDE.md
- [x] Canon research scripts (`npm run research`) + digest; docs switched to a straight Black Clover fan game (2026-12-06)

---
## Phase 1: Engine, loop, input
Goal: a rendered scene with a fixed-timestep loop and the input action layer.
- [x] `core/engine.js`: WebGLRenderer (antialias off, pixel ratio 1), scene, camera, resize, quality presets
- [x] `core/loop.js`: fixed 60 Hz update, interpolated render, tab-visibility pause
- [x] `core/input/*`: ActionState, keyboardMouse source (pointer lock), inputManager, gamepad source
- [x] `util/debug.js`: F3 overlay (fps, ms, draw calls, tris)
- [x] Placeholder arena: Hage greybox (`data/arenas/hage.js`), all props merged into 1 vertex-coloured mesh
Acceptance:
- Spinning cube responds to actions (move/jump/cast1..4 logged on screen).
- 60 fps in the empty scene on the T470s; draw calls < 30.
Verify: `npm run build`, run dev, screenshot of F3 overlay.
Verified 2026-12-06: build clean; F3 shows 10 draw calls / 1,100 tris; 55.9 fps measured on the Intel HD 520 in Chrome;
held actions listed in the overlay (the player replaced the spinning cube).

---
## Phase 2: Player + third-person camera
- [x] Placeholder Asta built from primitives (`player/astaModel.js`; GLB in Phase 6)
- [x] `playerController.js`: accel/decel movement, sprint, jump, gravity, ground + AABB collisions
- [x] Dodge roll with i-frames and stamina cost (+ input buffer, coyote time, variable jump)
- [x] `thirdPersonCamera.js`: orbit with mouse, smoothing, wall pull-in, shake API
- [x] Player state machine (idle, move, jump, dodge, attack, cast, hurt, dead; attack/cast are timed placeholders until Phases 3-4)
Acceptance: movement feels responsive; no jitter (interpolation correct); camera never clips through props.
Verified 2026-12-06: 20 Vitest unit tests (loop, input edges, collisions, jump height, crate landing, walk/sprint speeds,
dodge distance + i-frames, input buffering); walking and sprinting checked in the browser.
Still to check by hand: mouse-look feel and camera pull-in against walls (both need pointer lock, which automation can't grant).

---
## Phase 3: Asta's Anti Magic kit + skill pipeline
- [x] `antiMagicGauge.js` (Asta) and `mana.js` (mages): pools, gain/regen rules from COMBAT_AND_BALANCE
- [x] Skill pipeline: 4 slots, gauge cost check, cooldowns (in `player.js` `cancelInto`; a separate `grimoire.js` comes with the first mage)
- [x] `magic/projectiles.js` (pooled), `fx/vfx.js` (1-draw-call particles, slash trails, shockwaves, telegraph decals)
- [x] Asta skills: Bull Thrust, Black Slash, Black Hurricane, Black Meteorite; Demon-Slayer Sword 3-hit combo
- [x] Black Asta mode (gauge full + V, 10 s)
- [x] Attribute table (game rule) + Anti Magic bypass (`combat/combat.js`)
- [x] HUD v1: HP, Stamina, gauge, skill slots with cooldown sweep, Black Asta prompt
Acceptance: all four skills usable; gauge gates skills; zero allocations per frame during casting
(check with the browser performance profile); particle cap enforced.

---
## Phase 4: Enemies and combat
- [x] Hit detection: melee arc + sphere + projectile vs. hurt circles
- [x] Combat feel: hit-stop (60 / 110 ms), knockback, flash, screen shake, damage numbers, synthesized SFX
- [x] Anti Magic slash (180 ms window, destroys enemy spells, +12 gauge, breaks chain binds)
- [x] Enemy base + Thug (chase/telegraph/attack, attack tokens) + Rogue caster (kite/fire, leads the target)
- [x] Lock-on (`lockOn.js`): best target in view cone (nearest fallback), camera framing, auto-retarget on kill
- [x] Wave spawner: Ch 1 waves from `data/waves/ch1.js`, cap 6 active enemies
- [ ] Yuno as second playable (Wind Magic, mana): model + codex entry done; playable kit moved to the backlog
Acceptance: complete the Ch 1 waves as Asta; fps stays >= 30 with 6 enemies + effects on the T470s.

---
## Phase 5: Phone remote (standalone project)
See `docs/REMOTE_PROTOCOL.md` for the full spec.
- [x] `remote/server.js`: HTTPS (selfsigned, LAN IP in SAN, skips VirtualBox/VPN adapters), static serve, WS relay, QR in terminal, pairing code
- [x] `remote/public/`: phone UI (dynamic stick, buttons, tilt-to-look, left-handed mode), reconnect with backoff, wake lock
- [x] `game/src/core/input/phoneRemote.js`: connect + map to actions + rumble out
- [x] The remote server hosts the built game at `/game/` (same origin as `wss://`)
- [x] `remote/README.md` with troubleshooting
Verified 2026-12-06 with an automated end-to-end test: pairing, wrong-code rejection (4001), state relay, rumble, /game/ hosting.
Still to check by hand: playing on a real phone.
Acceptance: phone controls the player with < 100 ms perceived latency on the same Wi-Fi; keyboard still works at the same time.

---
## Phase 6: Content, polish, performance
- [x] Characters: procedural skinned humanoids (`game/src/characters/`) built from the researched designs, 1 draw call + outline each,
      procedural animator (walk/run, combo, skills, dodge, hurt, death). Optional later: hand-made GLBs.
- [x] Toon materials (3-band ramp) + inverted-hull outlines on characters
- [ ] Hage arena art pass: church, cottages, well, wheat fields, ruined tower; merged static meshes, instanced props, sky gradient
- [x] Boss: Revchi Salik (Chain Magic) with 2 phases (lash + parry, bind, shield, pillars, volleys)
- [x] Ch 1 story scenes (intro, boss, outro, defeat) + title screen with fan-game disclaimer + star rating
- [x] Character Codex page (`codex.html`): orbit each character, preview animations
- [x] Front end: opening (clover draw + grimoire open), main menu, chapter select, character select (3D pedestal), pause, settings
      (graphics, difficulty, volumes, sensitivity, invert, shake, damage numbers, FPS) and a Controls rebind screen.
- [x] Audio: synthesized SFX (16-voice cap) + procedural soundtrack (menu / battle / boss themes) + volume settings
- [x] Adaptive quality ('Auto': render scale 0.85 -> 0.75 -> 0.65 when the 2 s average frame > 40 ms)
- [x] CC0 asset pipeline + first pack imported (Kenney Fantasy Town Kit: 27 props, landmarks), docs/ASSETS.md
Acceptance: meets every row in `docs/PERFORMANCE.md`; a fresh playthrough takes about 5 minutes and is fun.

---
## Phase 7: Package (optional)
- [x] Web release: `.github/workflows/deploy-pages.yml` builds, tests and deploys to GitHub Pages (enable Pages > Source: GitHub Actions)
- [x] `npm run build` output served by `vite preview`
- [ ] Tauri (preferred, lighter than Electron on 8 GB RAM) or Electron wrapper for a desktop `.exe`
- [ ] Release notes and screenshots in README

---
## Backlog (only after Phase 6)
[x] Chapter 3 (Sosshi vs Heath Graice, allies Magna + Noelle), [x] data-driven chapters/arenas, [x] world map travel.
Chapters 2, 4, 5 (Exam, Dungeon vs Mars, Royal Capital vs Rades), Demon-Dweller Sword,
Arena mode + Star Awards ranking, playable Noelle/Magna/Luck, Ki Sense perfect dodge, Union Magic finishers, simple save of settings,
gamepad polish, co-op over the remote server.

---
# Prompts to give Claude Code
Run Claude Code from the repo root. Use these one at a time.

**Phase 1**
> Read CLAUDE.md and docs/PLAN.md. Implement Phase 1 only. Follow docs/ARCHITECTURE.md and
> docs/PERFORMANCE.md. When done, run the build, start the dev server, and tell me exactly what
> you verified. Tick the boxes in docs/PLAN.md.

**Phase 2**
> Phase 1 is done. Implement Phase 2. Keep gameplay code on the input action layer. Use fixed
> update + interpolation. Report fps and draw calls from the F3 overlay.

**Phase 3**
> Implement Phase 3. Spells are data-driven files in game/src/magic/spells/. Pool everything.
> Show me how you confirmed there are no per-frame allocations while casting.

**Phase 4**
> Implement Phase 4. Prioritize combat feel (hit-stop, knockback, shake) and the lock-on camera.
> Cap active enemies at 6 and keep 30+ fps.

**Phase 5**
> Implement Phase 5 following docs/REMOTE_PROTOCOL.md. No OpenSSL dependency; use the selfsigned
> package. Make sure it works on Windows. Document the certificate flow.

**Phase 6**
> Implement Phase 6 in the order listed. After each item, re-check docs/PERFORMANCE.md budgets.
