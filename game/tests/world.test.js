import { describe, it, expect } from 'vitest';
import { WORLD, REGIONS, SITES, ROADS, PAGES, LAKES, RIVER, heightAt, distToPath } from '../src/data/world.js';
import { StaticWorld } from '../src/world/colliders.js';
import { loadWorld, saveWorld } from '../src/game/worldSave.js';

const halves = { village: 46, capital: 54, snow: 42 };
describe('open world map', () => {
  it('keeps every region and site level', () => {
    for (const id in REGIONS) { const r = REGIONS[id], h = halves[id]; for (const [a, b] of [[0, 0], [h, h], [-h, h], [h, -h], [-h, 0]]) expect(heightAt(r.x + a, r.z + b, halves)).toBeCloseTo(0, 5); }
    for (const s of SITES) if (s.kind !== 'crossing') expect(Math.abs(heightAt(s.x, s.z, halves))).toBeLessThan(0.01);
  });
  it('keeps regions apart, inside the map and off the water', () => {
    const ids = Object.keys(REGIONS);
    for (const a of ids) for (const b of ids) if (a !== b) expect(Math.max(Math.abs(REGIONS[a].x - REGIONS[b].x), Math.abs(REGIONS[a].z - REGIONS[b].z))).toBeGreaterThan(halves[a] + halves[b] + 40);
    for (const s of [...SITES.filter((q) => q.kind !== 'crossing'), ...PAGES.filter((p) => p.id !== 'p3')]) { expect(Math.max(Math.abs(s.x), Math.abs(s.z))).toBeLessThan(WORLD.half - 30); expect(distToPath(s.x, s.z, RIVER.pts)).toBeGreaterThan(RIVER.w * 0.6); for (const l of LAKES) if (!l.ice) expect(Math.hypot(s.x - l.x, s.z - l.z)).toBeGreaterThan(l.r); }
  });
  it('joins every region to a road', () => { for (const id in REGIONS) { const r = REGIONS[id]; expect(Math.min(...ROADS.map((q) => distToPath(r.x, r.z, q.pts)))).toBeLessThan(halves[id] + 12); } });
});
describe('walkable bounds', () => {
  it('clamps to an off-centre square and stands on terrain', () => {
    const w = new StaticWorld(10); w.cx = 100; const p = { x: 200, z: 0 }; w.resolveCircle(p, 0.5, 0, 1.8, 0.3); expect(p.x).toBeCloseTo(109.5);
    w.terrain = () => 3; expect(w.groundHeight(100, 0, 0.4, 3, 0.3)).toBe(3);
  });
});
describe('world save', () => {
  it('round-trips and survives bad data', () => {
    const m = {}, st = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }, s = loadWorld(st); s.camps.add('toll'); s.pos = [1, 2, 3]; saveWorld(s, st);
    expect([...loadWorld(st).camps]).toEqual(['toll']); expect(loadWorld(st).pos).toEqual([1, 2, 3]);
    expect(loadWorld({ getItem: () => '{bad' }).pos).toBe(null);
  });
});
import { ActionState, BUTTONS } from '../src/core/input/actions.js';
import { DEFAULT_BINDINGS } from '../src/data/bindings.js';
describe('input layer', () => {
  it('knows every bound action, so no key is silently dropped', () => {
    for (const a in DEFAULT_BINDINGS) { expect(BUTTONS).toContain(a); const s = new ActionState(); s.beginTick(); s.setButton(a, true); s.commit(); expect(s.pressed(a)).toBe(true); }
  });
});
