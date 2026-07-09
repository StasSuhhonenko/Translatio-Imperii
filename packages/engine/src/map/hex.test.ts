import { describe, it, expect } from 'vitest';
import {
  neighbors,
  axialDistance,
  hexesInRange,
  axialRound,
  axialToPixel,
  pixelToAxial,
  axialToOffset,
  offsetToAxial,
  range,
} from './hex';
import type { HexCoord } from '../core/coords';

const SIZE = 24;

describe('hex math', () => {
  it('has six neighbors, each exactly one step away', () => {
    const center: HexCoord = { q: 2, r: -1 };
    const ns = neighbors(center);
    expect(ns).toHaveLength(6);
    ns.forEach((n) => expect(axialDistance(center, n)).toBe(1));
    // neighbors are distinct
    expect(new Set(ns.map((n) => `${n.q},${n.r}`)).size).toBe(6);
  });

  it('computes distance symmetrically with known values', () => {
    expect(axialDistance({ q: 0, r: 0 }, { q: 0, r: 0 })).toBe(0);
    expect(axialDistance({ q: 0, r: 0 }, { q: 3, r: -1 })).toBe(3);
    expect(axialDistance({ q: 3, r: -1 }, { q: 0, r: 0 })).toBe(3);
    expect(axialDistance({ q: -2, r: 2 }, { q: 2, r: -2 })).toBe(4);
  });

  it('produces 3n²+3n+1 hexes within radius n', () => {
    [0, 1, 2, 3].forEach((n) => {
      expect(hexesInRange({ q: 0, r: 0 }, n)).toHaveLength(3 * n * n + 3 * n + 1);
    });
    // every hex in range is within distance n
    hexesInRange({ q: 1, r: 1 }, 2).forEach((h) =>
      expect(axialDistance({ q: 1, r: 1 }, h)).toBeLessThanOrEqual(2),
    );
  });

  it('round-trips hex centers through pixel space', () => {
    range(-4, 4).forEach((q) =>
      range(-4, 4).forEach((r) => {
        const hex: HexCoord = { q, r };
        expect(pixelToAxial(axialToPixel(hex, SIZE), SIZE)).toEqual(hex);
      }),
    );
  });

  it('round-trips axial through odd-r offset', () => {
    range(0, 8).forEach((col) =>
      range(0, 8).forEach((row) => {
        const offset = { col, row };
        expect(axialToOffset(offsetToAxial(offset))).toEqual(offset);
      }),
    );
  });

  it('rounds fractional coordinates to a valid hex (q+r+s = 0)', () => {
    const rounded = axialRound({ q: 0.4, r: -0.2 });
    expect(Number.isInteger(rounded.q)).toBe(true);
    expect(Number.isInteger(rounded.r)).toBe(true);
  });
});
