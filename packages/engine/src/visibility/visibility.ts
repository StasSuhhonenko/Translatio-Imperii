import { contentIndex } from '@historicism/content';
import type { GameState } from '../core/state';
import type { PlayerId } from '../core/ids';
import type { HexCoord } from '../core/coords';
import { hexSetAdd, hexSetHas, hexSetUnion, type HexCoordSet } from '../core/hexset';
import { hexesInRange } from '../map/hex';
import { inBounds } from '../map/access';

/**
 * Fog of war lives in the engine, not the renderer (PLAN §3 invariant 8). Per-player visibility is a
 * pure function of game state: a tile is *visible now* if any of the player's units or cities has it
 * within sight range. `exploredTiles` (stored on `PlayerState`) is the running union of everything ever
 * seen; visible-now is always recomputed, never stored — the UI *asks* the engine what a player can see.
 * All three tile states the renderer draws (unexplored / explored-not-visible / visible) derive from
 * these two sets. Being pure and serializable, visibility replays and hashes like everything else.
 */

/** A city sees this radius. Units carry their own `sightRange` in content (scouts see farther). */
export const CITY_SIGHT_RANGE = 2;

function sightRangeOf(typeId: string): number {
  return contentIndex.unitById.get(typeId)?.sightRange ?? 1;
}

/** In-bounds hexes within `radius` of `center`. */
function seenFrom(state: GameState, center: HexCoord, radius: number): HexCoord[] {
  return hexesInRange(center, radius).filter((hex) => inBounds(state.map, hex));
}

/**
 * The set of tiles `playerId` can see this instant — union of every owned unit's and city's sight.
 * Recomputed on demand; never persisted.
 */
export function computeVisibleTiles(state: GameState, playerId: PlayerId): HexCoordSet {
  const fromUnits = Object.values(state.units)
    .filter((unit) => unit.ownerId === playerId)
    .flatMap((unit) => seenFrom(state, unit.position, sightRangeOf(unit.typeId)));
  const fromCities = Object.values(state.cities)
    .filter((city) => city.ownerId === playerId)
    .flatMap((city) => seenFrom(state, city.position, CITY_SIGHT_RANGE));
  return hexSetAdd({}, [...fromUnits, ...fromCities]);
}

/**
 * Fold the player's current visibility into their explored set — the one call every mutation that moves
 * sight (movement, founding, turn start) makes. Returns the same reference when nothing new was seen, so
 * it is cheap to call defensively.
 */
export function accumulateExplored(state: GameState, playerId: PlayerId): HexCoordSet {
  const player = state.players.find((p) => p.id === playerId);
  if (player === undefined) {
    return {};
  }
  return hexSetUnion(player.exploredTiles, computeVisibleTiles(state, playerId));
}

/**
 * Whether `playerId` currently has sight of `hex`. The engine-level seam for "commands that require
 * sight of a target validate against the issuer's visibility" (PLAN M3) — ranged actions in later
 * milestones gate on this; movement deliberately does not, since stepping into the unknown is how a map
 * gets explored.
 */
export function hasSightOf(state: GameState, playerId: PlayerId, hex: HexCoord): boolean {
  return hexSetHas(computeVisibleTiles(state, playerId), hex);
}
