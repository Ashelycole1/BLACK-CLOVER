import { describe, it, expect } from 'vitest';
import { Kit, house, well } from '../src/world/props.js';

const build = (fn, spec) => { const k = new Kit({ addBox() {} }); fn(k, spec); return k.buckets.get('roofRed'); };

/** Mean height of a slab's vertices near the ridge minus those at the eaves (axis = the direction the roof slopes). */
function ridgeMinusEaves(geo, axis) {
  const p = geo.attributes.position, d = [];
  for (let i = 0; i < p.count; i++) d.push([Math.abs(axis === 'z' ? p.getZ(i) : p.getX(i)), p.getY(i)]);
  const mid = (Math.min(...d.map((v) => v[0])) + Math.max(...d.map((v) => v[0]))) / 2;
  const mean = (a) => a.reduce((s, v) => s + v[1], 0) / a.length;
  return mean(d.filter((v) => v[0] < mid)) - mean(d.filter((v) => v[0] >= mid));
}

describe('gable roofs slope down from the ridge', () => {
  for (const [name, ry, axis] of [['0', 0, 'z'], ['90', Math.PI / 2, 'x'], ['180', Math.PI, 'z'], ['-90', -Math.PI / 2, 'x']]) {
    it(`house turned ${name} degrees`, () => {
      const slabs = build(house, { x: 0, z: 0, ry });
      expect(slabs).toHaveLength(2);
      for (const s of slabs) expect(ridgeMinusEaves(s, axis)).toBeGreaterThan(0.5);
    });
  }
  it('well', () => {
    const slabs = build(well, { x: 0, z: 0 });
    expect(slabs).toHaveLength(2);
    for (const s of slabs) expect(ridgeMinusEaves(s, 'z')).toBeGreaterThan(0.2);
  });
});
