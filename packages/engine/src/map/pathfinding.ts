import { contentIndex } from '@historicism/content';
import type { MapState } from '../core/state';
import type { HexCoord } from '../core/coords';
import { neighbors, axialDistance } from './hex';
import { tileAt } from './access';
import { hexKey } from '../core/hexset';

/**
 * A* pathfinding over the hex map (M3). Movement is weighted by each terrain's `movementCost` and blocked
 * by impassable terrain (ocean, mountains), both pure content — so tuning movement is a data change. The
 * search is isolated here next to the rest of the hex math and is unit-tested independently of the UI.
 *
 * The heuristic is `axialDistance` scaled by the cheapest tile cost (1), which is admissible (never
 * overestimates), so A* returns a genuine least-cost path.
 */

/** The cost to *enter* `hex`, or `null` if it is off-map or impassable. */
export function enterCost(map: MapState, hex: HexCoord): number | null {
  const tile = tileAt(map, hex);
  if (tile === undefined) {
    return null;
  }
  const terrain = contentIndex.terrainById.get(tile.terrainId);
  if (terrain === undefined || !terrain.passable) {
    return null;
  }
  return terrain.movementCost;
}

export function isPassable(map: MapState, hex: HexCoord): boolean {
  return enterCost(map, hex) !== null;
}

interface Frontier {
  readonly hex: HexCoord;
  readonly priority: number;
}

/** Pop the lowest-priority entry from a small frontier array (adequate for skeleton map sizes). */
function popCheapest(frontier: Frontier[]): Frontier {
  const bestIndex = frontier.reduce(
    (best, entry, i) => (entry.priority < frontier[best]!.priority ? i : best),
    0,
  );
  return frontier.splice(bestIndex, 1)[0]!;
}

/**
 * Least-cost path from `start` to `goal`, as the sequence of steps *after* `start` (so the last element
 * is `goal`). Returns `null` when `goal` is off-map, impassable, or unreachable. `start` itself is never
 * cost-checked — a unit may stand anywhere it already is.
 */
export function findPath(map: MapState, start: HexCoord, goal: HexCoord): HexCoord[] | null {
  if (enterCost(map, goal) === null) {
    return null;
  }
  const startKey = hexKey(start);
  const goalKey = hexKey(goal);

  const cameFrom = new Map<string, HexCoord | null>([[startKey, null]]);
  const costSoFar = new Map<string, number>([[startKey, 0]]);
  const frontier: Frontier[] = [{ hex: start, priority: 0 }];

  while (frontier.length > 0) {
    const current = popCheapest(frontier).hex;
    const currentKey = hexKey(current);
    if (currentKey === goalKey) {
      return reconstruct(cameFrom, start, goal);
    }
    neighbors(current).forEach((next) => {
      const step = enterCost(map, next);
      if (step === null) {
        return;
      }
      const newCost = costSoFar.get(currentKey)! + step;
      const nextKey = hexKey(next);
      const known = costSoFar.get(nextKey);
      if (known === undefined || newCost < known) {
        costSoFar.set(nextKey, newCost);
        cameFrom.set(nextKey, current);
        frontier.push({ hex: next, priority: newCost + axialDistance(next, goal) });
      }
    });
  }
  return null;
}

function reconstruct(
  cameFrom: Map<string, HexCoord | null>,
  start: HexCoord,
  goal: HexCoord,
): HexCoord[] {
  const path: HexCoord[] = [];
  let current: HexCoord | null = goal;
  while (current !== null && hexKey(current) !== hexKey(start)) {
    path.push(current);
    current = cameFrom.get(hexKey(current)) ?? null;
  }
  return path.reverse();
}
