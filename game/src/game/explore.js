// Free roam: walk the whole map, clear camps, rest at shrines (fast travel), find lost pages, start missions at their beacons.
// Works in map coordinates (data/world.js); the player lives in scene coordinates.
import * as THREE from 'three';
import { emit, on, EVENTS } from '../core/events.js';
import { REGIONS, SITES, PAGES } from '../data/world.js';
import { CHAPTERS } from '../data/menu.js';
import { Villagers } from '../world/villagers.js';
import { ExploreHud } from '../ui/exploreHud.js';
import { loadWorld, saveWorld } from './worldSave.js';
import { windTime } from '../world/ambience.js';

const SHRINES = SITES.filter((s) => s.kind === 'shrine'), CAMPS = SITES.filter((s) => s.kind === 'camp');
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;

function beam(color, r, h) { // soft light column, brightest at the foot
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uTime: windTime, uH: { value: h } },
    vertexShader: 'varying vec3 vP; varying float vF; void main() { vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uTime, uH; varying vec3 vP; varying float vF; void main() { float y = vP.y / uH; float bands = 0.72 + 0.28 * sin(vP.y * 1.4 - uTime * 3.0 + atan(vP.x, vP.z) * 3.0); gl_FragColor = vec4(uC, pow(1.0 - y, 2.2) * pow(vF, 1.6) * bands * 0.26); }' }));
  m.renderOrder = 4; return m;
}

export class Explore {
  /** g: { open (OpenWorld), scene, player, spawner, director, hud, cam, sfx, music, vfx, onMission(id), release(), resume() } */
  constructor(g) { this.g = g; this.save = loadWorld(); this.crowds = []; this.camp = null; this.t = 0; this.saveT = 0; this.zone = null; this.me = { x: 0, z: 0 }; this.prompt = null; this.closedAt = 0; }

  async start(onStep) {
    const { open, scene, player, cam } = this.g;
    await open.expand(onStep);
    this.ui = new ExploreHud(this.save, (id) => this.travel(id), () => this.closeMap());
    for (const id in REGIONS) { // people of each place (home already has its own cast)
      const r = REGIONS[id]; if (id === open.home) continue;
      const b = open.regions[id], pos = { get x() { return player.pos.x - b.x; }, get z() { return player.pos.z - b.z; } };
      const v = new Villagers(b.group, b.local, { pos }, r.arena); this.crowds.push([b, v]);
    }
    this.beacons = Object.entries(REGIONS).map(([id, r]) => {
      const s = open.regions[id].layout.spawn, at = { x: r.x + s.x, z: r.z + s.z - 4 }, m = beam(0xd3f04a, 0.8, 46), [x, z] = open.toScene(at.x, at.z);
      m.position.set(x, 0, z); scene.add(m); return { ...at, m, chapter: CHAPTERS.find((c) => c.id === r.chapter) };
    });
    this.lights = SHRINES.map((s) => { const m = beam(0x74d8ff, 0.7, 16), [x, z] = open.toScene(s.x, s.z); m.position.set(x, 0, z); m.visible = this.save.shrines.has(s.id); scene.add(m); return m; });
    const sheet = new THREE.PlaneGeometry(0.42, 0.56, 3, 1), p = sheet.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 8) * 0.05);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, side: THREE.DoubleSide });
    this.pages = PAGES.filter((q) => !this.save.pages.has(q.id)).map((q) => { const m = new THREE.Mesh(sheet, mat), [x, z] = open.toScene(q.x, q.z); m.position.set(x, open.world.floor(x, z) + 1.25, z); scene.add(m); return { ...q, m, y: m.position.y }; });
    on(EVENTS.PLAYER_DIED, () => this.fall());
    const h = REGIONS[open.home], sp = open.layout.spawn, [mx, mz, yaw] = this.save.pos ?? [h.x + sp.x, h.z + sp.z + 6, sp.yaw];
    this.place(mx, mz, yaw); cam.setYaw(yaw - Math.PI); this.ui.show(true);
    this.g.hud.showTip('The gates are open. Follow the lime beacons to missions, or wander. M opens the map, G interacts.', 9);
  }

  place(mx, mz, yaw = this.g.player.yaw) { const [x, z] = this.g.open.toScene(mx, mz); this.g.player.spawn({ x, y: this.g.open.world.floor(x, z), z, yaw }); this.g.open.track(x, z); }
  progress() { return { camps: [this.save.camps.size, CAMPS.length], pages: [this.save.pages.size, PAGES.length], shrines: [this.save.shrines.size, SHRINES.length] }; }

  update(dt, input) {
    const { open, player, hud, sfx } = this.g, me = this.me; this.t += dt;
    [me.x, me.z] = open.toMap(player.pos.x, player.pos.z);
    if (input.pressed('map') && performance.now() - this.closedAt > 250) { // the press that closed the map must not reopen it
      this.openMap(); return;
    }
    for (const [b, v] of this.crowds) if (b.group.visible) v.update(dt);
    this.discover();
    for (const q of this.pages) {
      if (!q.m || !near(q, me, 60)) { if (q.m) q.m.visible = false; continue; }
      q.m.visible = true; q.m.rotation.y = this.t * 1.6 + q.x; q.m.position.y = q.y + Math.sin(this.t * 2 + q.x) * 0.12;
      if (near(q, me, 1.7)) { this.g.scene.remove(q.m); q.m = null; this.save.pages.add(q.id); saveWorld(this.save); sfx.gaugeFull(); player.gauge.gain(30); this.g.vfx.burst(player.pos.x, player.pos.y + 1.3, player.pos.z, 26, 0xfff1c4, 3, 0.8, 0.22, -1, 1); this.ui.card('Lost page', `${this.save.pages.size} of ${PAGES.length} found`); }
    }
    this.prompt = this.interactable(); this.ui.prompt(this.prompt?.label);
    if (this.prompt && input.pressed('interact')) this.prompt.act();
    this.fights(dt);
    if (!this.camp && player.alive && player.hp < player.d.maxHp) player.heal(dt * 3);
    if ((this.saveT += dt) > 4 && !this.camp && player.ctrl.grounded) { this.saveT = 0; this.save.pos = [me.x, me.z, player.yaw]; saveWorld(this.save); }
    hud.root.classList.toggle('is-calm', !this.camp);
  }

  discover() {
    const me = this.me; let z = null;
    for (const id in REGIONS) { const r = REGIONS[id]; if (Math.max(Math.abs(me.x - r.x), Math.abs(me.z - r.z)) < this.g.open.regions[id].layout.half + 2) z = { id, title: r.title, sub: r.sub, region: true }; }
    if (!z) for (const s of SITES) if (near(s, me, s.r + 3)) z = { id: s.id, title: s.name, sub: { camp: this.save.camps.has(s.id) ? 'Camp cleared' : 'Bandits hold this place', shrine: 'Rest here to unlock fast travel', ruin: 'Older than any map', crossing: 'The river road' }[s.kind] };
    if (z?.id === this.zone) return; this.zone = z?.id ?? null; if (!z) return;
    if (z.region && !this.save.regions.has(z.id)) { this.save.regions.add(z.id); saveWorld(this.save); }
    this.ui.card(z.title, z.sub);
  }

  interactable() {
    const me = this.me; if (this.camp) return null;
    for (const b of this.beacons) if (near(b, me, 3.4)) return { label: `Start mission: ${b.chapter.title}`, act: () => { this.save.pos = [me.x, me.z + 5, this.g.player.yaw]; saveWorld(this.save); this.g.onMission(b.chapter); } };
    for (const [i, s] of SHRINES.entries()) if (near(s, me, 4.6)) {
      const known = this.save.shrines.has(s.id);
      return { label: known ? 'Rest and travel' : `Wake the ${s.name}`, act: () => { this.g.player.heal(999); this.g.player.gauge.gain(100); this.g.sfx.gaugeFull(); if (known) { this.openMap(); return; } this.save.shrines.add(s.id); saveWorld(this.save); this.lights[i].visible = true; this.g.vfx.ring(this.g.player.pos.x, this.g.player.pos.z, 7, 0x74d8ff, 0.8); this.ui.card(s.name, 'Fast travel unlocked'); } };
    }
    return null;
  }

  fights() {
    const { spawner, director, open, music, hud, sfx } = this.g, me = this.me;
    if (this.camp) {
      if (!near(this.camp, me, 62)) { for (const e of [...director.enemies]) spawner.despawn(e); spawner.active = false; spawner.queue = []; this.camp = null; music.play('explore'); this.ui.card('Camp abandoned', 'Come back when you are ready'); }
      return;
    }
    const c = CAMPS.find((s) => !this.save.camps.has(s.id) && near(s, me, s.r + 1)); if (!c || !this.g.player.alive) return;
    this.camp = c; const [x, z] = open.toScene(c.x, c.z);
    spawner.spawns = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return { x: x + Math.sin(a) * 7.5, z: z + Math.cos(a) * 7.5 }; }); spawner.spawnIndex = 0;
    music.play('battle'); sfx.wave(); hud.showBanner(c.name); emit(EVENTS.WAVE, 0, 'camp');
    spawner.startWave(c.enemies, () => { this.camp = null; this.save.camps.add(c.id); saveWorld(this.save); sfx.victory(); music.play('explore'); this.g.player.heal(60); this.ui.card('Camp cleared', `${this.save.camps.size} of ${CAMPS.length} camps`); });
  }

  /** Beaten while roaming: wake at the closest unlocked shrine, or the nearest village gate. */
  fall() {
    const { spawner, director, player, music } = this.g;
    setTimeout(() => {
      for (const e of [...director.enemies]) spawner.despawn(e); spawner.active = false; spawner.queue = []; this.camp = null;
      const spots = [...SHRINES.filter((s) => this.save.shrines.has(s.id)).map((s) => ({ x: s.x, z: s.z + 6 })), ...this.beacons.map((b) => ({ x: b.x, z: b.z + 6 }))].sort((a, b) => Math.hypot(a.x - this.me.x, a.z - this.me.z) - Math.hypot(b.x - this.me.x, b.z - this.me.z));
      player.alive = true; player.hp = player.d.maxHp; player.rootedT = 0; player.fsm.set('idle'); this.place(spots[0].x, spots[0].z); music.play('explore'); this.ui.card('Back on your feet', 'The camp has regrouped');
    }, 1800);
  }

  travel(id) { const s = SHRINES.find((q) => q.id === id), b = REGIONS[id] && this.beacons.find((q) => q.chapter.id === REGIONS[id].chapter); const to = s ?? b; if (!to) return; this.closeMap(); this.place(to.x, to.z + 6, Math.PI); this.g.cam.setYaw(0); this.g.sfx.dodge(); }
  openMap() { if (this.camp) { this.g.hud.showTip('You cannot travel during a fight.', 3); } this.g.release(); this.ui.map(this.me, this.g.player.yaw, this.progress(), !this.camp); }
  closeMap() { this.closedAt = performance.now(); this.ui.map(null); this.g.resume(); }

  render(dt) { for (const [b, v] of this.crowds) if (b.group.visible) v.render(dt); this.ui.compass(this.me, this.g.cam.yaw, this.beacons, this.save); }
}
