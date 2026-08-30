import { contentIndex } from '@historicism/content';
import type { UnitTypeId } from '@historicism/content';
import type { MapState } from '../core/state';
import type { HexCoord } from '../core/coords';
import { neighbors, axialEquals } from '../map/hex';
import { enterCost } from '../map/pathfinding';

/** A unit type's per-turn movement budget (points), 0 for an unknown type. */
export function unitMovement(typeId: UnitTypeId): number {
  return contentIndex.unitById.get(typeId)?.movement ?? 0;
}

export type MovementResult =
  | { readonly ok: true; readonly to: HexCoord; readonly spent: number; readonly steps: readonly HexCoord[] }
  | { readonly ok: false; readonly reason: 'EMPTY_PATH' | 'INVALID_PATH' | 'NO_MOVEMENT_LEFT' };

/** Whether `path` is a contiguous chain of adjacent hexes starting adjacent to `from`. */
function isContiguous(from: HexCoord, path: readonly HexCoord[]): boolean {
  return path.every((step, i) => {
    const prev = i === 0 ? from : path[i - 1]!;
    return neighbors(prev).some((n) => axialEquals(n, step));
  });
}

/**
 * Resolve a move along `path` under a `movementRemaining` budget (M3). The path must be contiguous from
 * `from` and every step passable, or the whole move is rejected — the UI builds the path with `findPath`,
 * so a malformed one signals a stale/hostile client, not normal play.
 *
 * Budget rule (Civ-standard): a unit with any movement left may always take at least its first step even
 * if that tile costs more than remains (crossing into hills/forest never strands a unit for a full turn);
 * subsequent steps stop once the budget is exhausted. The unit ends at the furthest reached tile.
 */
export function resolveMovement(
  map: MapState,
  from: HexCoord,
  path: readonly HexCoord[],
  movementRemaining: number,
): MovementResult {
  if (path.length === 0) {
    return { ok: false, reason: 'EMPTY_PATH' };
  }
  if (!isContiguous(from, path)) {
    return { ok: false, reason: 'INVALID_PATH' };
  }
  const costs = path.map((step) => enterCost(map, step));
  if (costs.some((cost) => cost === null)) {
    return { ok: false, reason: 'INVALID_PATH' };
  }
  if (movementRemaining <= 0) {
    return { ok: false, reason: 'NO_MOVEMENT_LEFT' };
  }

  const steps: HexCoord[] = [];
  let spent = 0;
  for (let i = 0; i < path.length; i++) {
    const cost = costs[i]!;
    const isFirst = steps.length === 0;
    if (spent + cost <= movementRemaining) {
      spent += cost;
      steps.push(path[i]!);
      continue;
    }
    if (isFirst) {
      // First-step-free rule: consume all remaining movement and take the one step.
      spent = movementRemaining;
      steps.push(path[i]!);
    }
    break;
  }

  return { ok: true, to: steps[steps.length - 1]!, spent, steps };
}
