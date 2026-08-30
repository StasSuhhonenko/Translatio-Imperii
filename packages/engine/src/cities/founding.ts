import { contentIndex } from '@historicism/content';
import type { CivId } from '@historicism/content';
import type { GameState } from '../core/state';
import type { HexCoord } from '../core/coords';
import { axialEquals } from '../map/hex';
import { isPassable } from '../map/pathfinding';

/**
 * City founding (M3). A settler founds on the tile it stands on, provided that tile is habitable
 * (passable land) and unoccupied by another city. Names come from the founding civ's pool via the
 * player's per-civ cursor — the non-destructive consumption of design §8, so an M5 civ switch keeps old
 * cities' names while new cities draw from the successor's pool.
 */

/** Whether a city already sits on `hex`. */
export function hasCityAt(state: GameState, hex: HexCoord): boolean {
  return Object.values(state.cities).some((city) => axialEquals(city.position, hex));
}

/** Whether `hex` can host a new city: habitable land with no city already there. */
export function canFoundCityAt(state: GameState, hex: HexCoord): boolean {
  return isPassable(state.map, hex) && !hasCityAt(state, hex);
}

/**
 * The name a city founded now by `civId` takes, given the player's current `cursor` into that civ's
 * pool. Wraps with a numeric suffix once the pool is exhausted so names stay unique without mutating
 * content. Falls back to a generic name only for an unknown/pool-less civ (shouldn't happen for real
 * content — the civ schema requires a non-empty pool).
 */
export function cityNameFor(civId: CivId, cursor: number): string {
  const pool = contentIndex.civById.get(civId)?.cityNames ?? [];
  if (pool.length === 0) {
    return `City ${cursor + 1}`;
  }
  const base = pool[cursor % pool.length]!;
  const wrap = Math.floor(cursor / pool.length);
  return wrap === 0 ? base : `${base} ${wrap + 1}`;
}
