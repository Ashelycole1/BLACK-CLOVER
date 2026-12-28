// Boot: engine, arena, characters, combat, enemies, UI, audio, Chapter 1 flow. See docs/ARCHITECTURE.md.
import './style.css';
import { Vector3 } from 'three';
import { Engine } from './core/engine.js';
import { Loop } from './core/loop.js';
import { InputManager } from './core/input/inputManager.js';
import { KeyboardMouseSource } from './core/input/keyboardMouse.js';
import { GamepadSource } from './core/input/gamepad.js';
import { PhoneRemoteSource } from './core/input/phoneRemote.js';
import { loadBindings } from './data/bindings.js';
import { on, EVENTS } from './core/events.js';
import { OpenWorld } from './world/openWorld.js';
import { material } from './world/arena.js';
import { Explore } from './game/explore.js';
import { BladeTrail } from './fx/bladeTrail.js';
import { bodyDetail } from './characters/farBody.js';
import { heatVein } from './characters/weapons.js';
import { setupLighting } from './world/lighting.js';
import { Villagers } from './world/villagers.js';
import { Ambience } from './world/ambience.js';
import { GrimoireCompanion } from './characters/grimoireCompanion.js';
import { ARENAS } from './data/arenas/index.js';
import { CHAPTER_DEFS } from './data/chapters.js';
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
import { AnimeFx } from './fx/animeFx.js';
import { BlobShadows } from './fx/blobShadows.js';
import { Director } from './enemies/director.js';
import { Spawner } from './enemies/spawner.js';
import { BOSS_EVENTS } from './enemies/revchi.js';
import { DebugOverlay } from './util/debug.js';
import { Hud } from './ui/hud.js';
import { DamageNumbers } from './ui/damageNumbers.js';
import { Dialogue } from './ui/dialogue.js';
import { Menu } from './ui/menu/menu.js';
import './ui/interface.css';
import './ui/menu/menu.css';
import { LobbyStage } from './game/lobbyStage.js';
import { BossIntro } from './game/bossIntro.js';
import { Music } from './audio/music.js';
import { settings, DIFFICULTY } from './core/settings.js';
import { ResultScreen } from './ui/resultScreen.js';
import { WorldMap } from './ui/worldMap.js';
import { CHAPTERS, ROSTER } from './data/menu.js';
import { Sfx } from './audio/sfx.js';
import { Chapter } from './game/chapter.js';
import { Allies } from './game/allies.js';
import { ArenaMode } from './game/arena.js';
import { Recorder } from './dev/recorder.js';
import { DemoPilot } from './dev/demoPilot.js';

const params = new URLSearchParams(location.search);
const CHAPTER_ID = CHAPTER_DEFS[params.get('chapter')] ? params.get('chapter') : 'ch1';
const CH = CHAPTER_DEFS[CHAPTER_ID];
const LAYOUT = ARENAS[CH.arena];
const PLAYER_SPAWN = LAYOUT.spawn;
window.cloverLoad?.(15, 'Lighting the lanterns…');
const engine = new Engine(document.getElementById('app'));
engine.canvas.setAttribute('role', 'img');
engine.canvas.setAttribute('aria-label', 'Clover Arena game view. Use the keyboard or mouse; the menus are readable by screen readers.');
const scene = engine.scene;
const SUN = new Vector3(-0.5, 0.3, 0.8).normalize(); // low dusk sun in the south-west
const lights = setupLighting(scene, engine.quality, LAYOUT.theme?.light || 'dusk', SUN);
window.cloverLoad?.(35, `Building ${LAYOUT.name}…`);
const open = new OpenWorld(scene, SUN, CH.arena), { world } = open;
const ambience = new Ambience(scene, { mats: { glass: material('glass'), water: material('water') }, sky: open.sky, isles: open.isles, chimneys: open.regions[open.home].chimneys, windmill: LAYOUT.windmill, weather: LAYOUT.theme?.weather }); // wind, fireflies, smoke, birds, windmill
open.dress().then(() => engine.bakeShadows()); // CC0 packs, if imported (docs/ASSETS.md)

// ---- input ----
const kbm = new KeyboardMouseSource(engine.canvas);
const input = new InputManager([kbm, new GamepadSource()]);

// ---- systems ----
const combat = new Combat();
const floor = (x, z) => world.floor(x, z);
const vfx = new Vfx(scene, engine.quality.particleCap, floor);
const fx = vfx.fx = new AnimeFx(scene, floor);
const blobs = new BlobShadows(scene);
const projectiles = new Projectiles(scene, world, combat, vfx);
const director = new Director();
const cam = new ThirdPersonCamera(engine.camera, world);

// ---- Asta ----
window.cloverLoad?.(55, 'Waking Asta…');
const astaModel = await createCharacter('asta', LOOKS.asta); // VRoid model if public/models/asta.vrm exists
scene.add(astaModel.root);
const player = new Player(ASTA, { world, combat, projectiles, vfx, cam, fx }, astaModel, new Animator(astaModel), animParams());
player.spawn(PLAYER_SPAWN);
player.assistTargets = combat.targets;
combat.add(player);
cam.setYaw(PLAYER_SPAWN.yaw - Math.PI);
const blade = astaModel.root.getObjectByName('weapon'), trail = blade?.userData.tip ? new BladeTrail(scene, blade) : null;

const ctx = { scene, world, combat, projectiles, vfx, fx, director, player };
const spawner = new Spawner(ctx, LAYOUT.enemySpawns);
const lockOn = new LockOn(cam, player, director);
const villagers = new Villagers(scene, world, player, CH.villagers); // townsfolk of this chapter's arena
const allies = new Allies(scene, ctx, CH.allies); // squadmates who fight beside Asta (Ch 3: Magna, Noelle)
const grimoire = new GrimoireCompanion(scene, fx); // Asta's five-leaf grimoire floats beside him
grimoire.follow(astaModel.root);
on(EVENTS.PLAYER_SKILL, () => grimoire.pulse());
on(EVENTS.BLACK_ASTA, (onOff) => { if (onOff) grimoire.pulse(); });

// ---- UI + audio ----
const hud = new Hud(ASTA.name, player.skills, ['1', '2', '3', '4']);
const dmg = new DamageNumbers();
const dialogue = new Dialogue();
const sfx = new Sfx();
const results = new ResultScreen(() => results.onRetry?.());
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
  if (target === player) { sfx.hurt(); fx.spark(target.pos.x, 1.2, target.pos.z, 0xff6b3d, 1.1); dmg.spawn(target.pos.x, 1.8, target.pos.z, dealt, 'taken'); return; }
  const ty = (target.pos.y || 0) + 1.15; fx.spark(target.pos.x, ty, target.pos.z, hit.heavy ? 0xffd98a : 0xf4ffd6, hit.heavy ? 2.2 : 1.35); if (hit.heavy) fx.spell.debris(target.pos.x, target.pos.z, 6, 3);
  sfx.hit(hit.heavy);
  dmg.spawn(target.pos.x, 1.9, target.pos.z, dealt, hit.heavy ? 'heavy' : 'normal');
});
on(COMBAT_EVENTS.KILL, (t) => { if (t !== player) { sfx.enemyDie(); fx.spell.wave(t.pos.x, t.pos.z, t.d?.kind === 'boss' ? 9 : 2.6, fx.hot, 0.6); if (t.d?.kind === 'boss') fx.slam(t.pos.x, t.pos.z, 4.5); } if (t.d?.kind === 'boss') villagers.setMood('cheer'); });
on(COMBAT_EVENTS.SPELL_CUT, (p) => { sfx.cut(); fx.spark(p.x, p.y, p.z, 0xe8ffe8, 1.8); });
const currentBoss = () => director.enemies.find((e) => e.d.kind === 'boss' && e.alive);
on(BOSS_EVENTS.SHIELD, (up) => { if (!up) { sfx.shieldBreak(); hud.showBanner('Shield shattered!', 1); } else { const b = currentBoss(); hud.showTip(`${b?.d.name || 'The boss'} raised ${b?.d.shieldName || 'a shield'}. Anti Magic shatters it!`, 4); } });
on(BOSS_EVENTS.PARRY, () => { sfx.shieldBreak(); hud.showBanner('PARRY!', 0.9); });
on(BOSS_EVENTS.PHASE, () => { const b = currentBoss(); hud.showBanner(b?.d.phaseLine || 'Phase 2!', 2); hud.showTip('Phase 2: destroy the pillars to break the armour, or keep moving.', 5); });

// ---- settings -> systems ----
const music = new Music(sfx);
settings.onChange((k, v) => {
  const vol = () => { sfx.setVolume(settings.get('masterVolume'), settings.get('sfxVolume')); music.setVolume(settings.get('masterVolume') * settings.get('musicVolume')); };
  if (k === 'quality') engine.setQualityMode(v);
  else if (k === 'masterVolume' || k === 'sfxVolume' || k === 'musicVolume') vol();
  else if (k === 'screenShake') cam.shakeEnabled = v;
  else if (k === 'damageNumbers') dmg.enabled = v;
  else if (k === 'difficulty') { combat.enemyDamageScale = DIFFICULTY[v].enemyDamage; player.gauge.gainScale = DIFFICULTY[v].gaugeGain; }
  else if (k === 'showFps') debug.el.hidden = !v;
});

// ---- game state: menu -> playing <-> paused -> results ----
const DEMO = params.has('demo');
const NO_LOCK = params.has('nolock') || DEMO;
const GOD = params.has('god');
const chapter = new Chapter(CH, { dialogue, hud, spawner, player, sfx, results });
let state = 'menu';
let mode = params.has('arena') ? 'arena' : 'story';
const restartUrl = () => `?${NO_LOCK ? 'nolock&' : ''}${mode === 'arena' ? 'arena' : mode === 'explore' ? 'explore' : `chapter=${CHAPTER_ID}&retry&play`}`;
const chapterUrl = (id) => `?${NO_LOCK ? 'nolock&' : ''}chapter=${id}&play`;
const arena = new ArenaMode({ hud, spawner, player, sfx, results });
const menu = new Menu({
  sfx,
  onStart: (id) => { if (id === CHAPTER_ID) startChapter(); else location.search = chapterUrl(id); },
  onArena: () => startArena(),
  onExplore: () => startExplore(),
  onMap: () => worldMap.render(CHAPTER_ID, unlocked()),
  onBindings: () => { kbm.bindings = loadBindings(); },
  onResume: () => { if (NO_LOCK) setPlaying(); else kbm.requestLock(); },
  onRestart: () => { location.search = restartUrl(); },
  onQuit: () => { location.search = NO_LOCK ? '?nolock' : ''; },
  onScreen: (name) => { lobby?.setShot(name === 'characters' ? 'focus' : name.startsWith('opening') ? name : 'squad'); },
  onCharacter: (c) => lobby?.setShot('focus', ROSTER.indexOf(c)),
});

// the lobby (squad waiting in the hall) plays behind the menus; it is freed when a chapter starts
let lobby = null;
if (!DEMO && !params.has('go') && !params.has('explore')) {
  lobby = new LobbyStage(ROSTER, LOOKS, (id) => createCharacter(id, LOOKS[id]), (i) => menu.characters(i));
  menu.root.prepend(lobby.plates); engine.stage = lobby;
  window.cloverLoad?.(70, 'Gathering the squad…'); await lobby.ready;
}
function leaveLobby() { if (!lobby) return; engine.stage = null; lobby.dispose(); lobby = null; engine.bakeShadows(); }
results.onRetry = () => { location.search = restartUrl(); };
const worldMap = new WorldMap();
const unlocked = () => CHAPTERS.filter((c) => c.ready).map((c) => c.id);
results.onNext = (next) => { results.el.hidden = true; worldMap.travel(CHAPTER_ID, next, unlocked()).then(() => { location.search = chapterUrl(next); }); };

function setPlaying() { state = 'playing'; menu.hide(); hud.root.hidden = false; leaveLobby(); }
function startChapter() {
  setPlaying();
  music.play('battle');
  cam.setYaw(PLAYER_SPAWN.yaw - Math.PI);
  if (!NO_LOCK) kbm.requestLock(); // the menu click is the user gesture pointer lock needs
  if (DEMO) { chapter.run(params.has('retry')); return; }
  const c = CHAPTERS.find((x) => x.id === CHAPTER_ID); menu.deploy(c.id, c.title, c.place); setTimeout(() => chapter.run(params.has('retry')), 2400);
}
function startArena() {
  mode = 'arena';
  setPlaying();
  music.play('battle');
  cam.setYaw(PLAYER_SPAWN.yaw - Math.PI);
  if (!NO_LOCK) kbm.requestLock();
  villagers.setMood('danger');
  arena.run();
}
let explore = null;
async function startExplore() {
  mode = 'explore'; setPlaying(); state = 'loading'; hud.root.hidden = true;
  if (!NO_LOCK) kbm.requestLock();
  const card = menu.deploy('ch1', 'Open world', 'Opening the gates', true);
  explore = new Explore({ open, scene, player, spawner, director, hud, cam, sfx, music, vfx,
    onMission: (c) => { location.search = `?${NO_LOCK ? 'nolock&' : ''}chapter=${c.id}&go`; },
    release: () => { state = 'map'; document.exitPointerLock?.(); }, resume: () => { state = 'playing'; if (!NO_LOCK) kbm.requestLock(); } });
  await explore.start((u, name) => card.step(u, name)); lights.follow(player.pos.x, player.pos.z);
  engine.renderer.compile(scene, engine.camera); engine.bakeShadows(); music.play('explore'); state = 'playing'; hud.root.hidden = false; card.done();
}
function pauseGame() { if (state !== 'playing') return; state = 'paused'; menu.pause(); }

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === engine.canvas;
  if (locked && state === 'paused') setPlaying();
  else if (!locked && state === 'playing' && results.el.hidden) pauseGame();
});
const bossIntro = new BossIntro(engine.camera, fx);
on(COMBAT_EVENTS.KILL, (t) => { if (t.d?.kind === 'boss' && mode === 'arena') { hud.setBoss(null); music.play('battle'); } });
on(EVENTS.WAVE, (i) => {
  villagers.setMood('danger');
  if (i === -2) { // arena mini-boss: no cinematic, straight to the fight
    music.play('boss');
    setTimeout(() => hud.setBoss(director.enemies.find((e) => e.d.kind === 'boss' && e.alive) || null), 100);
    return;
  }
  if (i !== -1) return;
  music.play('boss');
  const boss = director.enemies.find((e) => e.d.kind === 'boss');
  if (!boss || DEMO) return; // the demo autopilot keeps playing straight through
  hud.setBoss(boss);
  state = 'cutscene'; hud.root.hidden = true;
  sfx.chain();
  bossIntro.play(boss, boss.d.title || '').then(() => { if (state === 'cutscene') { state = 'playing'; hud.root.hidden = false; } });
});

hud.root.hidden = true;
window.cloverLoad?.(80, 'Summoning the villagers…');
spawner.prewarm(); // build enemy templates now, not mid-fight
requestAnimationFrame(() => { engine.renderer.compile(scene, engine.camera); if (lobby) menu.portraits = lobby.portraits(engine.renderer); window.cloverLoad?.(100); }); // pre-compile shaders, then reveal
if (DEMO || params.has('go')) startChapter();
else if (params.has('explore')) startExplore();
else {
  music.play('menu');
  if (params.has('arena')) { menu.root.classList.add('is-open'); menu.title(); }
  else if (params.has('play')) { menu.root.classList.add('is-open'); menu.chapters(); } else menu.opening();
}

// ---- phone remote (Phase 5): active when served by `npm run remote` or with ?remote=wss://ip:8443/ws ----
const remoteUrl = PhoneRemoteSource.urlFromPage();
if (remoteUrl) {
  const phone = new PhoneRemoteSource(remoteUrl);
  input.addSource(phone);
  phone.onInfo = (code) => hud.showTip(`Phone remote ready. Pairing code: ${code}`, 12);
  on(COMBAT_EVENTS.HIT, (hit, target) => phone.rumble(target === player ? 120 : 40, target === player ? 0.9 : 0.4));
}

// ---- recording + demo autopilot (devlogs / YouTube / TikTok) ----
const recorder = new Recorder(engine.canvas, sfx);
if (DEMO) input.addSource(new DemoPilot({ player, director, projectiles, dialogue, results, cam }));
if (params.has('record')) {
  recorder.start(DEMO ? 'demo' : 'session');
  const secs = +params.get('record');
  if (secs > 0) setTimeout(() => recorder.stop(), secs * 1000);
}
results.onExplore = () => { location.search = NO_LOCK ? '?nolock&explore' : '?explore'; };
results.onShow = (win) => { state = 'results'; villagers.setMood(win ? 'cheer' : 'danger'); if (recorder.recording) setTimeout(() => recorder.stop(), 2500); };

let wasFull = false;
const loop = new Loop({
  update(dt) {
    const s = input.update();
    if (s.pressed('debug')) debug.toggle();
    if (state === 'playing' && NO_LOCK && s.pressed('pause')) { pauseGame(); return; }
    if (state === 'cutscene') { // boss rises out of the ground during the intro; nothing else moves
      for (const e of director.enemies) if (e.fsm.is('spawn')) e.update(dt);
      if (s.pressed('attack') || s.pressed('jump')) bossIntro.skip();
      return;
    }
    if (state === 'menu' || state === 'results') villagers.update(dt);
    if (state !== 'playing') return;
    villagers.update(dt);
    allies.update(dt, director.aliveCount > 0);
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
    if (mode === 'explore') explore.update(dt, s); else if (mode === 'arena') arena.update(dt); else chapter.update(dt);
    if (player.gauge.full && !wasFull && !player.gauge.blackAsta) sfx.gaugeFull();
    wasFull = player.gauge.full;
  },
  render(alpha, frameDt) {
    if (state === 'menu') {
      lobby?.update(frameDt); engine.render(); engine.sample(frameDt); debug.frame(frameDt); return; // nothing in the arena is on screen
    } else if (state === 'cutscene') {
      player.render(1, frameDt);
      spawner.render(1, frameDt);
      bossIntro.render(frameDt);
    } else {
      const live = state === 'playing';
      const a = live ? alpha : 1;
      player.render(a, live ? frameDt : 0);
      spawner.render(a, live ? frameDt : 0);
      const r = astaModel.root.position;
      cam.render(r.x, r.y, r.z, frameDt, a);
    }
    const pp = astaModel.root.position, live = state === 'playing' && combat.hitstop <= 0;
    open.track(pp.x, pp.z); if (lights.follow(pp.x, pp.z)) engine.bakeShadows();
    if (explore) { ambience.follow(pp.x, pp.z); if (state === 'playing') explore.render(frameDt); }
    const st = player.state, swing = st === 'attack' || st === 'slash' || st === 'skill', dark = player.gauge.blackAsta;
    fx.hot = dark ? 0xff6a48 : 0xe6ff9a; heatVein(dark ? 1 : 0); fx.spell.aura(pp, dark, 0xff6a48, frameDt); trail?.update(live ? frameDt : 0, swing, fx.hot, dark ? 0x1a0508 : 0x0b0a18);
    ambience.update(state === 'paused' ? 0 : frameDt);
    villagers.render(state === 'paused' ? 0 : frameDt);
    allies.render(state === 'paused' ? 0 : frameDt);
    grimoire.follow(astaModel.root); grimoire.root.visible = !!grimoire.root.children.length;
    grimoire.update(state === 'paused' ? 0 : frameDt);
    blobs.begin();
    blobs.add(astaModel.root, 1.2, world.groundHeight(player.pos.x, player.pos.z, 0.4, player.pos.y, 0.1));
    for (const e of director.enemies) { blobs.add(e.h.root, 1.3, floor(e.pos.x, e.pos.z)); if (e.d.kind !== 'boss') bodyDetail(e.h, Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z)); }
    for (const v of villagers.list) if (v.h.root.visible) blobs.add(v.h.root);
    for (const a of allies.list) blobs.add(a.h.root);
    blobs.end();
    fx.update(state === 'playing' || state === 'cutscene' ? frameDt : 0);
    engine.render();
    engine.sample(frameDt);
    recorder.afterRender();
    hud.update(player, engine.camera, frameDt);
    dmg.update(engine.camera, frameDt);
    debug.frame(frameDt);
  },
});
loop.start();

// dev-only handle for debugging in the browser console (stripped from production builds)
if (import.meta.env.DEV) window.__clover = { open, fx, vfx, hud, get explore() { return explore; }, get lobby() { return lobby; }, player, director, combat, spawner, lockOn, cam, projectiles, chapter, recorder, menu, music, engine, settings, grimoire, fx, villagers, bossIntro };
