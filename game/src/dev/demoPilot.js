// Demo autopilot (?demo): plays Chapter 1 by itself for trailers and session recordings.
// It is an INPUT SOURCE: it only produces actions, exactly like a keyboard or the phone remote (ADR-006).
// ?god keeps Asta alive so a recording always reaches the boss.

export class DemoPilot {
  device = 'demo';

  constructor(g) {
    this.g = g; // { player, director, projectiles, dialogue, results }
    this.t = 0; this.press = null; this.hold = 0; this.skill = 0; this.walk = 0;
    this.tick = 0; this.stuck = 0; this.unstick = 0; this.side = 1;
  }

  /** Push the move axis toward a target (camera-relative: the action layer expects stick input). */
  steerTo(state, p, t) {
    const cam = this.g.cam; if (!cam) return;
    const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); // inverse of player.captureInput's camera mapping
    state.addAxis('move', (dx * c - dz * s) / d, (-dx * s - dz * c) / d);
    state.setButton('sprint', true);
  }

  poll(state) {
    const { player: p, director, projectiles, dialogue, results } = this.g;
    this.tick++;
    if (!results.el.hidden) return false;
    if (dialogue.active) { if (this.tick % 20 === 0) state.setButton('jump', true); return true; }
    let tg = p.lockTarget;
    if (!tg && this.tick % 10 === 0) { state.setButton('lockOn', true); return true; }
    if (!tg) { // nothing in lock range: head for the nearest enemy anywhere in the arena
      let bd = Infinity;
      for (const e of director.enemies) { if (!e.alive) continue; const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z); if (d < bd) { bd = d; tg = e; } }
      if (tg) { this.steerTo(state, p, tg); return true; }
    }
    const d = tg ? Math.hypot(tg.pos.x - p.pos.x, tg.pos.z - p.pos.z) : 99;
    const threat = projectiles.list.some((q) => q.active && q.team === 'enemy' && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 3.4);
    const telegraphed = director.enemies.some((e) => e.alive && e.fsm.is('telegraph') && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 2.6);
    const every = (n) => this.tick % n === 0;
    if (threat && every(4)) state.setButton('antiMagicSlash', true);
    else if (telegraphed && every(6) && p.stamina.value > 30) { state.addAxis('move', Math.random() < 0.5 ? 1 : -1, -0.3); state.setButton('dodge', true); }
    else if (p.gauge.full && !p.gauge.blackAsta) state.setButton('transform', true);
    else if (p.gauge.value >= 35 && d < 4.5 && every(30)) state.setButton(`cast${1 + (this.skill++ % 4)}`, true);
    else if (d < 2.6) { if (every(9)) state.setButton('attack', true); }
    else if (tg) {
      // walls: if pushing forward but not moving, side-step for a moment
      this.stuck = p.ctrl.horizontalSpeed() < 0.8 ? this.stuck + 1 : 0;
      if (this.stuck > 40) { this.unstick = 60; this.stuck = 0; this.side = -this.side; }
      if (this.unstick > 0) { this.unstick--; state.addAxis('move', this.side, 0.3); } else state.addAxis('move', 0, 1);
      if (d > 7) state.setButton('sprint', true);
    }
    return true;
  }
}
