import { describe, it, expect } from 'vitest';
import { resolveMovement, unitMovement } from './movement';
import { flatMap } from '../testing/fixtures';
import { offsetToAxial, neighbors } from '../map/hex';

const map = flatMap(8, 4, 'grassland');
const origin = offsetToAxial({ col: 0, row: 0 });

/** The first `count` steps of a straight eastward walk from `origin` on the flat map. */
function eastward(count: number) {
  const path = [];
  let current = origin;
  for (let i = 0; i < count; i++) {
    // direction {q:1,r:0} is the eastward neighbor for pointy-top axial.
    current = { q: current.q + 1, r: current.r };
    path.push(current);
  }
  return path;
}

describe('unitMovement', () => {
  it('reads the content movement budget, 0 for unknown types', () => {
    expect(unitMovement('scout')).toBe(3);
    expect(unitMovement('warrior')).toBe(2);
    expect(unitMovement('nope')).toBe(0);
  });
});

describe('resolveMovement', () => {
  it('moves the full path when the budget covers it', () => {
    const result = resolveMovement(map, origin, eastward(2), 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.spent).toBe(2);
    expect(result.to).toEqual({ q: 2, r: 0 });
    expect(result.steps).toHaveLength(2);
  });

  it('stops partway when the budget runs out', () => {
    const result = resolveMovement(map, origin, eastward(3), 2);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.to).toEqual({ q: 2, r: 0 });
    expect(result.spent).toBe(2);
  });

  it('always allows the first step even if the tile costs more than remains (first-step-free)', () => {
    const hilly = flatMap(4, 3, 'hills'); // enter cost 2 everywhere
    const result = resolveMovement(hilly, origin, [{ q: 1, r: 0 }], 1);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.to).toEqual({ q: 1, r: 0 });
    expect(result.spent).toBe(1); // consumed all remaining
  });

  it('rejects an empty path', () => {
    const result = resolveMovement(map, origin, [], 2);
    expect(result).toEqual({ ok: false, reason: 'EMPTY_PATH' });
  });

  it('rejects a non-contiguous path', () => {
    const result = resolveMovement(map, origin, [{ q: 3, r: 3 }], 2);
    expect(result).toEqual({ ok: false, reason: 'INVALID_PATH' });
  });

  it('rejects a path through impassable terrain', () => {
    const sea = flatMap(4, 3, 'ocean');
    const step = neighbors(origin).find((n) => n.q === 1 && n.r === 0)!;
    const result = resolveMovement(sea, origin, [step], 2);
    expect(result).toEqual({ ok: false, reason: 'INVALID_PATH' });
  });

  it('rejects when no movement remains', () => {
    const result = resolveMovement(map, origin, eastward(1), 0);
    expect(result).toEqual({ ok: false, reason: 'NO_MOVEMENT_LEFT' });
  });
});
