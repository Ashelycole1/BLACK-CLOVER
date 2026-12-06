import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { AntiMagicGauge } from '../src/magic/antiMagicGauge.js';
import { Mana } from '../src/magic/mana.js';
import { Combat, attributeMultiplier, newAttackId } from '../src/combat/combat.js';
import { Projectiles } from '../src/magic/projectiles.js';
import { StaticWorld } from '../src/world/colliders.js';
import { Player } from '../src/player/player.js';
import { ActionState } from '../src/core/input/actions.js';
import { ASTA } from '../src/data/characters/asta.js';
import { GAUGE, BLACK_ASTA, ASTA_COMBO } from '../src/data/skills/asta.js';
import { animParams } from '../src/characters/animator.js';

const DT = 1 / 60;
const vfx = { trail() {}, ring() {}, burst() {} };
const dummy = (x, z) => ({ pos: { x, y: 0, z }, radius: 0.4, team: 'enemy', alive: true, lastAttackId: 0, hits: 0,
  receiveHit(h) { this.hits++; return h.damage; } });

describe('Anti Magic gauge (Asta has no mana)', () => {
  it('fills from hits and cuts, caps at max, and refuses unaffordable skills', () => {
    const g = new AntiMagicGauge(GAUGE, BLACK_ASTA);
    expect(g.canAfford(15)).toBe(false);
    g.gain(GAUGE.onCut * 10);
    expect(g.value).toBe(GAUGE.max);
    expect(g.spend(35)).toBe(true);
    expect(g.value).toBe(65);
  });
  it('Black Asta needs a full gauge, discounts skills by spending transformation time, and drains', () => {
    const g = new AntiMagicGauge(GAUGE, BLACK_ASTA);
    g.gain(50); expect(g.transform()).toBe(false);
    g.gain(50); expect(g.transform()).toBe(true);
    const before = g.blackTime;
    expect(g.spend(40)).toBe(true); // 40 * 0.5 = 20% of the transformation
    expect(g.blackTime).toBeCloseTo(before - BLACK_ASTA.duration * 0.2);
    for (let i = 0; i < BLACK_ASTA.duration * 60 + 2; i++) g.update(DT);
    expect(g.blackAsta).toBe(false); expect(g.value).toBe(0);
  });
  it('decays only after the out-of-combat delay', () => {
    const g = new AntiMagicGauge(GAUGE, BLACK_ASTA);
    g.gain(40);
    for (let i = 0; i < 60 * 3; i++) g.update(DT);
    expect(g.value).toBe(40);
    for (let i = 0; i < 60 * 3; i++) g.update(DT);
    expect(g.value).toBeLessThan(40);
  });
});

describe('mana (mages)', () => {
  it('backlash fires at half power when short of mana', () => {
    const m = new Mana({ max: 20 });
    expect(m.spend(15)).toBe(1);
    expect(m.spend(15)).toBe(0.5);
  });
});

describe('combat queries', () => {
  it('arc hits targets in front only, once per attack id', () => {
    const c = new Combat();
    const front = dummy(0, 2), back = dummy(0, -2);
    c.add(front); c.add(back);
    const hit = { attackId: newAttackId(), team: 'player', damage: 10 };
    expect(c.arc({ x: 0, y: 0, z: 0 }, 0, 2.5, 2, hit)).toBe(1);
    expect(c.arc({ x: 0, y: 0, z: 0 }, 0, 2.5, 2, hit)).toBe(0); // same swing can't double-hit
    expect(front.hits).toBe(1); expect(back.hits).toBe(0);
    expect(c.hitstop).toBeGreaterThan(0.04);
  });
  it('Anti Magic ignores the attribute table', () => {
    expect(attributeMultiplier('antiMagic', 'fire')).toBe(1);
    expect(attributeMultiplier('water', 'fire')).toBe(1.25);
    expect(attributeMultiplier('fire', 'water')).toBe(0.8);
  });
});

describe('projectiles and the Anti Magic slash', () => {
  it('an enemy spell is destroyed by a slash arc in front, not behind', () => {
    const scene = new THREE.Scene(), c = new Combat();
    const pr = new Projectiles(scene, new StaticWorld(30), c, vfx);
    pr.fire({ team: 'enemy', x: 0, z: 2, vx: 0, vz: -5, damage: 10 });
    pr.fire({ team: 'enemy', x: 0, z: -2, vx: 0, vz: 5, damage: 10 });
    expect(pr.cutInArc({ x: 0, y: 1, z: 0 }, 0, 2.8, 2.8)).toBe(1);
    expect(pr.list.filter((p) => p.active).length).toBe(1);
  });
  it('an uncut spell hits the player', () => {
    const scene = new THREE.Scene(), c = new Combat();
    const pr = new Projectiles(scene, new StaticWorld(30), c, vfx);
    const target = { ...dummy(0, 0), team: 'player' };
    c.add(target);
    pr.fire({ team: 'enemy', x: 0, y: 0.5, z: 3, vx: 0, vz: -8, damage: 10 });
    for (let i = 0; i < 40; i++) pr.update(DT);
    expect(target.hits).toBe(1);
  });
});

describe('Asta moves', () => {
  const make = () => {
    const combat = new Combat(), world = new StaticWorld(30);
    const projectiles = new Projectiles(new THREE.Scene(), world, combat, vfx);
    const p = new Player(ASTA, { world, combat, projectiles, vfx }, null, null, animParams());
    p.assistTargets = combat.targets;
    return { p, combat, projectiles };
  };
  const tick = (p, s, press = []) => { s.beginTick(); for (const b of press) s.setButton(b, true); s.commit(); p.captureInput(s, 0, DT); p.update(DT); };

  it('chains the Demon-Slayer combo to the third hit and lands damage', () => {
    const { p, combat } = make();
    const e = dummy(0, 1.5); combat.add(e);
    const s = new ActionState();
    let maxStep = 0;
    for (let i = 0; i < 120; i++) { tick(p, s, i % 8 === 0 ? ['attack'] : []); maxStep = Math.max(maxStep, p.comboStep); }
    expect(maxStep).toBe(ASTA_COMBO.length - 1);
    expect(e.hits).toBeGreaterThanOrEqual(3);
    expect(p.gauge.value).toBeGreaterThan(0);
  });
  it('refuses a skill without gauge and uses it with gauge', () => {
    const { p } = make();
    const s = new ActionState();
    tick(p, s, ['cast1']); tick(p, s);
    expect(p.state).not.toBe('skill');
    p.gauge.gain(50);
    tick(p, s, ['cast1']);
    expect(p.state).toBe('skill');
    expect(p.cooldowns[0]).toBeGreaterThan(0);
  });
  it('the Anti Magic slash cuts an incoming spell and charges the gauge', () => {
    const { p, projectiles } = make();
    const s = new ActionState();
    projectiles.fire({ team: 'enemy', x: 0, z: -2, vx: 0, vz: 2, damage: 10 }); // in front (camYaw 0 => facing -Z after aim)
    p.yaw = Math.PI;
    tick(p, s, ['antiMagicSlash']);
    for (let i = 0; i < 12; i++) tick(p, s);
    expect(projectiles.list.some((q) => q.active)).toBe(false);
    expect(p.gauge.value).toBe(GAUGE.onCut);
  });
});
