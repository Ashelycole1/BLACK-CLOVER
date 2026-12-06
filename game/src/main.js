// Boot: engine, arena, characters, combat, enemies, UI, audio, Chapter 1 flow. See docs/ARCHITECTURE.md.
import './style.css';
import { Vector3 } from 'three';
import { Engine } from './core/engine.js';
import { Loop } from './core/loop.js';
import { InputManager } from './core/input/inputManager.js';
import { KeyboardMouseSource } from './core/input/keyboardMouse.js';
import { GamepadSource } from './core/input/gamepad.js';
import { on, EVENTS } from './core/events.js';
import { buildArena } from './world/arena.js';
import { setupLighting } from './world/lighting.js';
import { PLAYER_SPAWN } from './data/arenas/hage.js';
import { SPAWNS } from './data/waves/ch1.js';
import { ASTA } from './data/characters/asta.js';
import { LOOKS } from './data/characters/looks.js';
import { createCharacter } from './characters/factory.js';
import { Animator, animParams } from './characters/animator.js';
import { Player } from './player/player.js';
import { ThirdPersonCamera } from './camera/thirdPersonCamera.js';
import { LockOn } from './camera/lockOn.js';
import { Combat, COMBAT_EVENTS } from './combat/combat.js';
import { Projectiles } from './magic/projectiles.js';
import { Vfx } from './fx/vfx.js';
import { Director } from './enemies/director.js';
import { Spawner } from './enemies/spawner.js';
import { BOSS_EVENTS } from './enemies/revchi.js';
import { DebugOverlay } from './util/debug.js';
import { Hud } from './ui/hud.js';
import { DamageNumbers } from './ui/damageNumbers.js';
import { Dialogue } from './ui/dialogue.js';
import { TitleScreen } from './ui/titleScreen.js';
import { ResultScreen } from './ui/resultScreen.js';
import { Sfx } from './audio/sfx.js';
import { Chapter1 } from './game/chapter1.js';
import { Recorder } from './dev/recorder.js';
import { DemoPilot } from './dev/demoPilot.js';

const params = new URLSearchParams(location.search);
const engine = new Engine(document.getElementById('app'));
const scene = engine.scene;
const SUN = new Vector3(-0.5, 0.3, 0.8).normalize(); // low dusk sun in the south-west
setupLighting(scene, engine.quality, 'dusk', SUN);
const { world } = buildArena(scene, SUN);

// ---- input ----
const kbm = new KeyboardMouseSource(engine.canvas);
const input = new InputManager([kbm, new GamepadSource()]);

// ---- systems ----
const combat = new Combat();
const vfx = new Vfx(scene, engine.quality.particleCap);
const projectiles = new Projectiles(scene, world, combat, vfx);
const director = new Director();
const cam = new ThirdPersonCamera(engine.camera, world);

// ---- Asta ----
const astaModel = await createCharacter('asta', LOOKS.asta); // VRoid model if public/models/asta.vrm exists
scene.add(astaModel.root);
const player = new Player(ASTA, { world, combat, projectiles, vfx, cam }, astaModel, new Animator(astaModel), animParams());
player.spawn(PLAYER_SPAWN);
player.assistTargets = combat.targets;
combat.add(player);
cam.setYaw(PLAYER_SPAWN.yaw - Math.PI);

const ctx = { scene, world, combat, projectiles, vfx, director, player };
const spawner = new Spawner(ctx, SPAWNS);
const lockOn = new LockOn(cam, player, director);

// ---- UI + audio ----
const hud = new Hud(ASTA.name, player.skills, ['1', '2', '3', '4']);
const dmg = new DamageNumbers();
const dialogue = new Dialogue();
const sfx = new Sfx();
const results = new ResultScreen(() => { location.search = params.has('nolock') ? '?nolock&retry' : '?retry'; });
const debug = new DebugOverlay(engine.renderer);
debug.lines = () => {
  const p = player.pos;
  return [
    `state ${player.state}${player.invulnerable ? ' (i-frames)' : ''}   combo ${player.comboStep}   grounded ${player.ctrl.grounded}`,
    `pos ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}   speed ${player.ctrl.horizontalSpeed().toFixed(1)}`,
    `hp ${player.hp}  stamina ${player.stamina.value.toFixed(0)}  gauge ${player.gauge.value.toFixed(0)}${player.gauge.blackAsta ? ' BLACK ASTA' : ''}`,
    `enemies ${director.aliveCount}  projectiles ${projectiles.list.filter((q) => q.active).length}  quality ${engine.qualityName}`,
    `input [${input.state.heldList().join(' ')}]  device ${input.state.lastDevice}`,
  ];
};

// ---- feedback wiring (events -> HUD / audio / numbers) ----
on(EVENTS.STAMINA_EMPTY, () => { hud.flashStamina(); sfx.refuse(); });
on(EVENTS.SKILL_REFUSED, (slot) => { hud.refuseSlot(slot); sfx.refuse(); });
on(EVENTS.PLAYER_LAND, () => { cam.shake(0.03, 0.06); sfx.land(); });
on(EVENTS.PLAYER_JUMP, () => sfx.jump());
on(EVENTS.PLAYER_DODGE, () => sfx.dodge());
on(EVENTS.PLAYER_SWING, (step) => sfx.swing(step === 2));
on(EVENTS.PLAYER_SKILL, (id) => { if (id === 'blackMeteorite') setTimeout(() => sfx.slam(), 820); else sfx.swing(true); });
on(EVENTS.PERFECT_DODGE, () => { hud.showBanner('Perfect dodge! +gauge', 0.9); });
on(EVENTS.BLACK_ASTA, (onOff) => { if (onOff) { sfx.blackAsta(); hud.showBanner('BLACK ASTA', 1.5); } });
on(EVENTS.ROOT_BROKEN, () => { sfx.cut(); hud.showBanner('Chains cut!', 0.9); });
on(EVENTS.ENEMY_ATTACK, (e, kind) => { if (kind === 'cast' || kind === 'volley') sfx.enemyCast(); if (kind === 'lash' || kind === 'bind') sfx.chain(); });
on(COMBAT_EVENTS.HIT, (hit, target, dealt) => {
  if (target === player) { sfx.hurt(); dmg.spawn(target.pos.x, 1.8, target.pos.z, dealt, 'taken'); return; }
  sfx.hit(hit.heavy);
  dmg.spawn(target.pos.x, 1.9, target.pos.z, dealt, hit.heavy ? 'heavy' : 'normal');
});
on(COMBAT_EVENTS.KILL, (t) => { if (t !== player) sfx.enemyDie(); });
on(COMBAT_EVENTS.SPELL_CUT, () => sfx.cut());
on(BOSS_EVENTS.SHIELD, (up) => { if (!up) { sfx.shieldBreak(); hud.showBanner('Shield shattered!', 1); } else hud.showTip('Revchi raised a CHAIN SHIELD. Anti Magic shatters it!', 4); });
on(BOSS_EVENTS.PARRY, () => { sfx.shieldBreak(); hud.showBanner('PARRY!', 0.9); });
on(BOSS_EVENTS.PHASE, () => { hud.showBanner('Revchi: "Chains, rise!"', 2); hud.showTip('Phase 2: destroy the chain pillars or keep moving.', 5); });
let wasFull = false;

// ---- pause: pointer lock (or ?nolock for keyboard-only/automation) ----
const DEMO = params.has('demo');
const NO_LOCK = params.has('nolock') || DEMO;
let started = NO_LOCK, paused = !NO_LOCK;
const title = new TitleScreen(() => kbm.requestLock());
title.setPaused(paused, started);
document.addEventListener('pointerlockchange', () => {
  paused = !NO_LOCK && document.pointerLockElement !== engine.canvas;
  if (!paused && !started) { started = true; chapter.run(params.has('retry')); }
  title.setPaused(paused && results.el.hidden, started); // never cover the results screen
});
const chapter = new Chapter1({ dialogue, hud, spawner, player, sfx, results });
if (NO_LOCK) chapter.run(params.has('retry'));

// ---- recording + demo autopilot (devlogs / YouTube / TikTok) ----
const recorder = new Recorder(engine.canvas, sfx);
if (DEMO) input.addSource(new DemoPilot({ player, director, projectiles, dialogue, results }));
if (params.has('record')) {
  recorder.start(DEMO ? 'demo' : 'session');
  const secs = +params.get('record');
  if (secs > 0) setTimeout(() => recorder.stop(), secs * 1000);
}
results.onShow = () => { if (recorder.recording) setTimeout(() => recorder.stop(), 2500); };
const GOD = params.has('god');

const loop = new Loop({
  update(dt) {
    const s = input.update();
    if (s.pressed('debug')) debug.toggle();
    if (paused || !results.el.hidden) return;
    cam.update(dt, s);
    if (dialogue.active) {
      if (s.pressed('attack') || s.pressed('jump')) dialogue.advance();
      dialogue.update(dt);
      return;
    }
    player.captureInput(s, cam.yaw, dt);
    if (s.pressed('lockOn')) lockOn.toggle();
    lockOn.update(dt);
    if (combat.hitstop > 0) { combat.hitstop -= dt; return; } // hit-stop: freeze the world for a few frames
    if (GOD) player.hp = player.d.maxHp;
    player.update(dt);
    spawner.update(dt);
    projectiles.update(dt);
    vfx.update(dt);
    chapter.update(dt);
    if (player.gauge.full && !wasFull && !player.gauge.blackAsta) sfx.gaugeFull();
    wasFull = player.gauge.full;
  },
  render(alpha, frameDt) {
    const a = paused ? 1 : alpha;
    player.render(a, paused ? 0 : frameDt);
    spawner.render(a, paused ? 0 : frameDt);
    const r = astaModel.root.position;
    cam.render(r.x, r.y, r.z, frameDt, a);
    engine.render();
    recorder.afterRender();
    hud.update(player, engine.camera, frameDt);
    dmg.update(engine.camera, frameDt);
    debug.frame(frameDt);
  },
});
loop.start();

// dev-only handle for debugging in the browser console (stripped from production builds)
if (import.meta.env.DEV) window.__clover = { player, director, combat, spawner, lockOn, cam, projectiles, chapter, recorder };
