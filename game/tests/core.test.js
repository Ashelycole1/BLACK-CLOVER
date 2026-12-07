import { describe, it, expect } from 'vitest';
import { radialDeadzone, angleDelta, approach } from '../src/util/math.js';
import { stepAccumulator, FIXED_DT } from '../src/core/loop.js';
import { ActionState } from '../src/core/input/actions.js';
import { loadBindings, DEFAULT_BINDINGS } from '../src/data/bindings.js';
import { Stamina } from '../src/player/stamina.js';
import { ASTA } from '../src/data/characters/asta.js';

describe('math', () => {
  it('radial deadzone zeroes small input and rescales the rest', () => {
    const o = { x: 0, y: 0 };
    expect(radialDeadzone(0.1, 0.05, 0.15, o)).toEqual({ x: 0, y: 0 });
    radialDeadzone(1, 0, 0.15, o);
    expect(o.x).toBeCloseTo(1); expect(o.y).toBeCloseTo(0);
    radialDeadzone(0.575, 0, 0.15, o);
    expect(o.x).toBeCloseTo(0.5);
  });
  it('angleDelta takes the short way round', () => {
    expect(angleDelta(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(angleDelta(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2);
  });
  it('approach clamps at target', () => {
    expect(approach(0, 1, 0.3)).toBeCloseTo(0.3);
    expect(approach(0.9, 1, 0.3)).toBe(1);
  });
});

describe('fixed-step loop', () => {
  const out = { steps: 0, acc: 0, alpha: 0 };
  it('runs two steps for a 30 fps frame', () => {
    stepAccumulator(0, 1 / 30, out);
    expect(out.steps).toBe(2);
    expect(out.acc).toBeLessThan(FIXED_DT);
  });
  it('carries remainder as alpha', () => {
    stepAccumulator(0, FIXED_DT * 1.5, out);
    expect(out.steps).toBe(1);
    expect(out.alpha).toBeCloseTo(0.5);
  });
  it('drops huge hitches instead of spiralling', () => {
    stepAccumulator(0, 3, out);
    expect(out.steps).toBe(5);
    expect(out.acc).toBeLessThan(FIXED_DT);
  });
});

describe('ActionState', () => {
  it('tracks pressed / down / released edges', () => {
    const s = new ActionState();
    s.beginTick(); s.setButton('jump', true); s.commit();
    expect(s.pressed('jump')).toBe(true); expect(s.down('jump')).toBe(true);
    s.beginTick(); s.setButton('jump', true); s.commit();
    expect(s.pressed('jump')).toBe(false); expect(s.down('jump')).toBe(true);
    s.beginTick(); s.commit();
    expect(s.released('jump')).toBe(true); expect(s.down('jump')).toBe(false);
  });
  it('merges sources and clamps move to unit length', () => {
    const s = new ActionState();
    s.beginTick(); s.addAxis('move', 1, 1); s.addAxis('move', 1, 0); s.commit();
    expect(Math.hypot(s.axis('move').x, s.axis('move').y)).toBeCloseTo(1);
  });
});

describe('bindings', () => {
  it('never binds dodge to Ctrl (Ctrl+W closes the tab)', () => {
    expect(DEFAULT_BINDINGS.dodge.some((k) => k.startsWith('Control'))).toBe(false);
  });
  it('falls back to defaults on corrupt storage', () => {
    const bad = { getItem: () => '{not json' };
    expect(loadBindings(bad)).toEqual({ ...DEFAULT_BINDINGS });
  });
});

describe('stamina', () => {
  it('refuses a dodge without enough stamina', () => {
    const st = new Stamina(ASTA.stamina);
    for (let i = 0; i < 4; i++) expect(st.spend(25)).toBe(true);
    expect(st.spend(25)).toBe(false);
  });
  it('locks sprint when exhausted until recovered', () => {
    const st = new Stamina(ASTA.stamina);
    let ticks = 0;
    while (!st.exhausted && ticks < 60 * 20) { st.update(1 / 60, true); ticks++; }
    expect(ticks / 60).toBeCloseTo(100 / 12, 1); // drains 12/s from full
    st.update(1 / 60, true); // still holding sprint: refused while exhausted
    expect(st.exhausted).toBe(true);
    expect(st.canSprint()).toBe(false);
    for (let i = 0; i < 60 * 2; i++) st.update(1 / 60, false);
    expect(st.exhausted).toBe(false);
  });
});

import { saveBinding, resetBindings, keyLabel } from '../src/data/bindings.js';
describe('rebinding', () => {
  const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: (k) => { delete m[k]; } }; };
  it('saves a new primary key and refuses Ctrl', () => {
    const s = mem();
    expect(saveBinding('dodge', 'KeyX', s)).toBe(true);
    expect(loadBindings(s).dodge[0]).toBe('KeyX');
    expect(saveBinding('dodge', 'ControlLeft', s)).toBe(false);
    resetBindings(s);
    expect(loadBindings(s).dodge[0]).toBe('AltLeft');
  });
  it('labels keys for humans', () => { expect(keyLabel('KeyQ')).toBe('Q'); expect(keyLabel('Mouse2')).toBe('Right click'); });
});
