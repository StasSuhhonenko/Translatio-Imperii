import type { CivId, TerrainId, UnitTypeId } from '@historicism/content';
import type { RngState } from '../rng/rng';
import type { PlayerId, UnitId, CityId } from './ids';
import type { HexCoord } from './coords';

/**
 * Save-schema version. Bumped whenever `GameState`'s serialized shape changes; `save/` migrates
 * older saves forward. It is co-located with `GameState` because it versions this exact shape.
 *   v1 (M1): initial shape.
 *   v2 (M2): `MapState.tiles` added.
 * Later milestones bump it again: research + fog of war (M3), civPath + pendingChoice (M5).
 */
export const SAVE_VERSION = 2;

export interface PlayerSetup {
  readonly id: PlayerId;
  readonly civId: CivId;
}

export interface GameSetup {
  readonly seed: string;
  readonly players: readonly PlayerSetup[];
  readonly map?: { readonly width: number; readonly height: number };
}

export interface PlayerState {
  readonly id: PlayerId;
  /** Reference into content; the civ currently held. Swapped by `applyCivSwitch` in M5. */
  readonly civId: CivId;
  // Deliberately NOT in the M1 skeleton (added later via versioned save migrations, per PLAN §3):
  //   research: ResearchState        (M3)
  //   exploredTiles: HexCoordSet     (M3, fog of war)
  //   civPath: CivPathEntry[]        (M5)
  //   pendingChoice: PendingChoice | null  (M5, per-player successor choice)
}

/** A single map tile: its axial position and the terrain that occupies it. */
export interface TileState {
  readonly position: HexCoord;
  readonly terrainId: TerrainId;
}

export interface MapState {
  readonly width: number;
  readonly height: number;
  /** Tiles in row-major odd-r offset order: index `row * width + col`. */
  readonly tiles: readonly TileState[];
}

export interface UnitState {
  readonly id: UnitId;
  readonly ownerId: PlayerId;
  readonly typeId: UnitTypeId;
  readonly position: HexCoord;
}

export interface CityState {
  readonly id: CityId;
  readonly ownerId: PlayerId;
  readonly name: string;
  readonly position: HexCoord;
}

/**
 * The complete, serializable game state — a plain-data document with no class instances, so
 * save/load is a straight JSON round-trip (PLAN §3). All fields are declared `readonly`: the only
 * way to change state is `applyCommand` (which uses Immer internally to produce the next state).
 * Never assume `players.length === 1` or that `players[0]` is "the" player (PLAN §3 invariant 2).
 */
export interface GameState {
  readonly saveVersion: number;
  readonly seed: string;
  readonly rngState: RngState;
  readonly turn: number;
  readonly currentEraIndex: number;
  readonly eraTurnCounter: number;
  readonly map: MapState;
  readonly players: readonly PlayerState[];
  readonly activePlayerId: PlayerId;
  readonly cities: Readonly<Record<CityId, CityState>>;
  readonly units: Readonly<Record<UnitId, UnitState>>;
}
