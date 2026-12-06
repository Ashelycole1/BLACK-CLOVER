import { describe, it, expect } from 'vitest';
import { StaticWorld } from '../src/world/colliders.js';
import { PlayerController } from '../src/player/playerController.js';
import { Player } from '../src/player/player.js';
import { ActionState } from '../src/core/input/actions.js';
import { ASTA } from '../src/data/characters/asta.js';
import { ASTA_COMBO } from '../src/data/skills/asta.js';
import { animParams } from '../src/characters/animator.js';

const DT = 1 / 60;
const stubCtx = (world) => ({
  world,
  combat: { arc: () => 0, sphere: () => 0, targets: [] },
  projectiles: { cutInArc: () => 0, cutInSphere: () => 0, fire() {} },
  vfx: { trail() {}, ring() {}, burst() {} },
});
const makePlayer = () => new Player(ASTA, stubCtx(new StaticWorld(30)), null, null, animParams());

function run(player, input, ticks, press = {}) {
  for (let i = 0; i < ticks; i++) {
    input.beginTick();
    if (press.move) input.addAxis('move', press.move.x, press.move.y);
    for (const b of press.hold || []) input.setButton(b, true);
    if (i === 0) for (const b of press.tap || []) input.setButton(b, true);
    input.commit();
    player.captureInput(input, 0, DT);
    player.update(DT);
  }
}

describe('collision world', () => {
  it('pushes a circle out of a box and keeps it inside bounds', () => {
    const w = new StaticWorld(10);
    w.addBox(0, 0, 2, 2, 2);
    const p = { x: 1.2, z: 0 };
    expect(w.resolveCircle(p, 0.4, 0, 1.5, 0.3)).toBe(true);
    expect(p.x).toBeCloseTo(1.4);
    const q = { x: 50, z: -50 };
    w.resolveCircle(q, 0.4, 0, 1.5, 0.3);
    expect(q.x).toBeCloseTo(9.6); expect(q.z).toBeCloseTo(-9.6);
  });
  it('ignores low boxes you can step onto, and reports their height', () => {
    const w = new StaticWorld(10);
    w.addBox(0, 0, 2, 2, 0.4);
    const p = { x: 0.9, z: 0 };
    expect(w.resolveCircle(p, 0.4, 0, 1.5, 0.5)).toBe(false);
    expect(w.groundHeight(0.9, 0, 0.4, 0, 0.5)).toBeCloseTo(0.4);
  });
  it('raycast hits the nearest box', () => {
    const w = new StaticWorld(30);
    w.addBox(0, -5, 2, 2, 4);
    const d = w.raycast({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, 20);
    expect(d).toBeCloseTo(4);
  });
});

describe('controller', () => {
  it('jumps about 1.4 m and lands', () => {
    const c = new PlayerController(ASTA, new StaticWorld(30));
    c.jump();
    let peak = 0, landed = false;
    for (let i = 0; i < 120; i++) { if (c.integrate(DT) === 'landed') landed = true; peak = Math.max(peak, c.pos.y); }
    expect(peak).toBeGreaterThan(1.2); expect(peak).toBeLessThan(1.6);
    expect(landed).toBe(true); expect(c.pos.y).toBe(0);
  });
  it('can land on a crate after jumping onto it', () => {
    const w = new StaticWorld(30);
    w.addBox(0, -1.5, 1.2, 1.2, 1.0);
    const c = new PlayerController(ASTA, w);
    c.jump();
    for (let i = 0; i < 90; i++) { c.steer(DT, 0, -1, 5); c.integrate(DT); if (c.pos.z < -1.5) c.setHorizontal(0, 0); }
    expect(c.pos.y).toBeCloseTo(1.0);
  });
});

describe('player state machine', () => {
  it('walks, sprints faster, and stops', () => {
    const p = makePlayer();
    const s = new ActionState();
    run(p, s, 60, { move: { x: 0, y: 1 } });
    expect(p.state).toBe('move');
    expect(p.ctrl.horizontalSpeed()).toBeCloseTo(ASTA.move.walkSpeed);
    expect(p.pos.z).toBeLessThan(-2); // camYaw 0 => forward is -Z
    run(p, s, 60, { move: { x: 0, y: 1 }, hold: ['sprint'] });
    expect(p.ctrl.horizontalSpeed()).toBeCloseTo(ASTA.move.sprintSpeed);
    run(p, s, 60);
    expect(p.state).toBe('idle');
  });
  it('dodge rolls the right distance with i-frames and costs stamina', () => {
    const p = makePlayer();
    const s = new ActionState();
    let sawIframes = false;
    run(p, s, 1, { move: { x: 1, y: 0 }, tap: ['dodge'] });
    expect(p.state).toBe('dodge');
    for (let i = 0; i < 40; i++) { run(p, s, 1); if (p.invulnerable) sawIframes = true; }
    expect(sawIframes).toBe(true);
    expect(p.pos.x).toBeGreaterThan(ASTA.dodge.distance * 0.9);
    expect(p.stamina.value).toBeLessThan(ASTA.stamina.max);
  });
  it('buffers a dodge pressed just before the attack ends', () => {
    const p = makePlayer();
    const s = new ActionState();
    run(p, s, 1, { tap: ['attack'] });
    expect(p.state).toBe('attack');
    const c = ASTA_COMBO[0];
    run(p, s, Math.round((c.windup + c.active + c.recover - 0.08) / DT));
    run(p, s, 1, { tap: ['dodge'] }); // pressed during attack
    run(p, s, 8);
    expect(p.state).toBe('dodge');
  });
});
