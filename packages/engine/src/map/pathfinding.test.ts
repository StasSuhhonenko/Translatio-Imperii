import { describe, it, expect } from 'vitest';
import { findPath, enterCost, isPassable } from './pathfinding';
import { axialDistance } from './hex';
import { flatMap } from '../testing/fixtures';
import type { MapState, TileState } from '../core/state';
import { offsetToAxial } from './hex';

/** A flat grassland map with a vertical wall of `mountains` (impassable) down a column. */
function walledMap(width: number, height: number, wallCol: number): MapState {
  const base = flatMap(width, height);
  const tiles: TileState[] = base.tiles.map((tile, i) => {
    const col = i % width;
    return col === wallCol ? { ...tile, terrainId: 'mountains' } : tile;
  });
  return { ...base, tiles };
}

describe('pathfinding — enterCost / passability', () => {
  it('reads movement cost from terrain and blocks impassable tiles', () => {
    const grass = flatMap(3, 3, 'grassland');
    expect(enterCost(grass, offsetToAxial({ col: 1, row: 1 }))).toBe(1);

    const hills = flatMap(3, 3, 'hills');
    expect(enterCost(hills, offsetToAxial({ col: 1, row: 1 }))).toBe(2);

    const sea = flatMap(3, 3, 'ocean');
    expect(enterCost(sea, offsetToAxial({ col: 1, row: 1 }))).toBeNull();
    expect(isPassable(sea, offsetToAxial({ col: 1, row: 1 }))).toBe(false);
  });

  it('returns null off the map', () => {
    expect(enterCost(flatMap(3, 3), { q: 99, r: 99 })).toBeNull();
  });
});

describe('pathfinding — findPath (A*)', () => {
  it('finds a direct path on open terrain, excluding the start', () => {
    const map = flatMap(6, 3);
    const start = offsetToAxial({ col: 0, row: 0 });
    const goal = offsetToAxial({ col: 3, row: 0 });
    const path = findPath(map, start, goal);
    expect(path).not.toBeNull();
    expect(path![path!.length - 1]).toEqual(goal);
    expect(path!.some((h) => h.q === start.q && h.r === start.r)).toBe(false);
    // On uniform terrain the least-cost path is the straight hex distance.
    expect(path!.length).toBe(axialDistance(start, goal));
  });

  it('routes around an impassable wall', () => {
    // A wall on col 2 with a gap at the bottom row forces a detour.
    const width = 5;
    const height = 4;
    const walled = walledMap(width, height, 2);
    const openGap = walled.tiles.findIndex(
      (_t, i) => i % width === 2 && Math.floor(i / width) === height - 1,
    );
    const tiles = walled.tiles.map((t, i) =>
      i === openGap ? { ...t, terrainId: 'grassland' } : t,
    );
    const map = { ...walled, tiles };

    const start = offsetToAxial({ col: 0, row: 0 });
    const goal = offsetToAxial({ col: 4, row: 0 });
    const path = findPath(map, start, goal);
    expect(path).not.toBeNull();
    // Every step avoids the wall column's mountains.
    path!.forEach((hex) => expect(isPassable(map, hex)).toBe(true));
  });

  it('returns null when the goal is unreachable (fully walled off)', () => {
    const map = walledMap(5, 3, 2);
    const start = offsetToAxial({ col: 0, row: 0 });
    const goal = offsetToAxial({ col: 4, row: 0 });
    expect(findPath(map, start, goal)).toBeNull();
  });

  it('returns null when the goal itself is impassable', () => {
    const map = flatMap(3, 3, 'grassland');
    const seaTiles = map.tiles.map((t, i) => (i === 4 ? { ...t, terrainId: 'ocean' } : t));
    const sea = { ...map, tiles: seaTiles };
    const start = offsetToAxial({ col: 0, row: 0 });
    expect(findPath(sea, start, offsetToAxial({ col: 1, row: 1 }))).toBeNull();
  });
});
