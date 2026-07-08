import { describe, it, expect } from 'vitest';
import { seedRng, nextFloat, Rng } from './rng';

function floats(seed: string, count: number): number[] {
  const rng = Rng.fromSeed(seed);
  return Array.from({ length: count }, () => rng.float());
}

describe('seeded RNG', () => {
  it('is deterministic for a given seed', () => {
    expect(floats('seed-A', 8)).toEqual(floats('seed-A', 8));
  });

  it('differs across seeds', () => {
    expect(floats('seed-A', 8)).not.toEqual(floats('seed-B', 8));
  });

  it('produces floats in [0, 1)', () => {
    floats('range-check', 200).forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });

  it('nextInt stays within [min, max)', () => {
    const rng = Rng.fromSeed('ints');
    const values = Array.from({ length: 300 }, () => rng.int(3, 9));
    values.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThan(9);
      expect(Number.isInteger(value)).toBe(true);
    });
  });

  it('Rng helper matches the pure functions and reports its advanced state', () => {
    const viaClass = new Rng(seedRng('same'));
    const drawn = viaClass.float();
    const pure = nextFloat(seedRng('same'));
    expect(drawn).toBe(pure.value);
    expect(viaClass.getState()).toEqual(pure.state);
  });

  it('pick throws on an empty array', () => {
    expect(() => Rng.fromSeed('x').pick([])).toThrow();
  });
});
