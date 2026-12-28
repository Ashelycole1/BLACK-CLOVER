# Architecture

## Layout
```
game/src/
  main.js                  boot: create Engine, load assets, start Game
  core/
    engine.js              renderer, scene, resize, quality settings
    loop.js                fixed-timestep update (60 Hz) + render with interpolation
    assets.js              GLTF/texture loading + cache, loading screen hook
    events.js              tiny event bus (emit/on) + EVENTS registry
    input/
      actions.js           action names + state (pressed, justPressed, axes)
      keyboardMouse.js     source: keyboard + mouse + pointer lock
      phoneRemote.js       source: WebSocket client to remote/ server
      gamepad.js           source: Gamepad API (optional)
      inputManager.js      merges sources into one action state per frame
  characters/
    humanBody.js           CC0 human mesh: blend builds, cut and drape clothing
    humanoid.js            dressed, skinned character from a looks spec; spawnHumanoid() clones templates
    farBody.js             light body swapped in for people beyond about 9 m
    hair.js, weapons.js    hairstyles, Demon-Slayer/Demon-Dweller swords, chains
    animator.js, poses.js  procedural locomotion + keyframed action poses (visual only)
  combat/combat.js         damage formula, arc/sphere hit queries, hit-stop, combat events
  fx/vfx.js                particles (1 draw call), telegraph decals
  fx/spellFx.js, glsl.js   shader effects: arcs, flares, shockwaves, ground cracks, debris, rush, gust, aura (pooled)
  fx/bladeTrail.js         ribbon sampled from the real blade
  game/explore.js          free roam: camps, shrines, lost pages, mission beacons; worldSave.js keeps progress
  ui/exploreHud.js         compass, place cards, prompt, travel map
  world/openWorld.js       one map, home region at the scene origin; expand() adds the other regions; tiles hidden by distance
  world/arena.js           buildRegion(): one settlement from its layout (data/arenas/)
  world/buildings.js, ground.js, flame.js   building kit, terrain and water, campfires
  game/chapter1.js         chapter flow: scenes, waves, boss, results
  codex/main.js            Character Codex page
  player/
    player.js              entity: locomotion states, gauge, cooldowns, Black Asta, hits
    astaMoves.js           combo, Anti Magic slash, 4 skills
    playerData.js          tunables
    playerController.js    kinematic capsule: accel movement, gravity, coyote/variable jump, collisions
    stamina.js             stamina pool (sprint/dodge/regen/exhaustion)
    astaModel.js           placeholder primitive model (until the GLB)
  camera/
    thirdPersonCamera.js   follow cam, collision pull-in, shake
    lockOn.js              target selection + camera framing
  magic/
    antiMagicGauge.js      Asta's gauge (no mana, canon)
    mana.js                mana pool + regen rules (mages)
    grimoire.js            equipped spell slots, page swap
    attributes.js          advantage table
    spellRunner.js         cast pipeline: cost check -> cast time -> spawn behavior
    spells/                one file per spell (data + behavior)
    projectiles.js         pooled projectile system
    vfx.js                 pooled sprite/particle effects
  enemies/
    enemy.js               base entity + melee/caster state machines
    revchi.js              Ch 1 boss + chain pillars
    director.js            attack tokens + separation
    spawner.js             waves
  world/
    arena.js               builds the arena from data/arenas/*.js (props merged into 1 mesh)
    colliders.js           StaticWorld: AABBs, step-up ground query, circle push-out, raycast
    lighting.js            hemisphere + directional, time-of-day presets
  ui/
    hud.js                 DOM overlay HUD
    pauseMenu.js
    damageNumbers.js
  audio/
    audio.js               WebAudio wrapper, pooled one-shots
  util/
    pool.js, math.js, stateMachine.js, debug.js (fps/draw calls overlay, toggle with F3)
  data/
    bindings.js            default key bindings + input tuning
    characters/asta.js     Asta tunables (yuno.js etc. later)
    arenas/hage.js         Chapter 1 layout + spawn
game/tests/              Vitest unit tests for pure logic (npm test)
```

## Principles
- **Fixed update, variable render.** Gameplay runs at 60 Hz fixed; render interpolates.
- **Input abstraction.** Gameplay reads `input.action('cast1')`, `input.axis('move')`; never device APIs.
- **Data-driven.** Spells, enemies, waves are plain objects in data files.
- **Pooling.** Projectiles, particles, damage numbers, audio voices are pooled. No GC spikes.
- **Simple collisions.** Capsule vs. static AABB/cylinder colliders + ground plane. Spatial hash only if needed.
- **Quality levels** (`engine.js`): `low` (default for this machine), `medium`, `high`; they toggle
  pixel ratio, shadows, particle caps, draw distance.

## Remote project (`remote/`)
Standalone: HTTPS static server for the phone page + WebSocket relay. Independent of the game
(any web game can connect). See `REMOTE_PROTOCOL.md`.

## Data flow
```
Keyboard/Mouse ┐
Gamepad        ├─> inputManager ─> action state ─> player / camera / spellRunner
Phone (WS)     ┘
```
