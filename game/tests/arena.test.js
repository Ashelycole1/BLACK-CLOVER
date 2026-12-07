import { describe, it, expect } from 'vitest';
import { waveFor } from '../src/game/arena.js';

const count = (groups, type) => groups.filter(([t]) => t === type).reduce((a, [, n]) => a + n, 0);

describe('Arena waves', () => {
  it('starts gentle and escalates', () => {
    expect(count(waveFor(1), 'thug')).toBeLessThanOrEqual(3);
    expect(count(waveFor(1), 'rogueMage')).toBe(0);
    expect(count(waveFor(8), 'thug') + count(waveFor(8), 'rogueMage')).toBeGreaterThan(count(waveFor(2), 'thug'));
  });
  it('brings Revchi back every 5th wave', () => {
    for (const n of [5, 10, 15]) expect(count(waveFor(n), 'revchi')).toBe(1);
    for (const n of [1, 4, 6, 9]) expect(count(waveFor(n), 'revchi')).toBe(0);
  });
  it('never exceeds the 6 active-enemy budget by much per group', () => {
    for (let n = 1; n < 40; n++) for (const [, k] of waveFor(n)) expect(k).toBeLessThanOrEqual(6);
  });
});
