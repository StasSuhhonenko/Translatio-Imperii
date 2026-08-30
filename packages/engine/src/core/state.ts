import type { CivId, TerrainId, TechId, UnitTypeId } from '@historicism/content';
import type { RngState } from '../rng/rng';
import type { PlayerId, UnitId, CityId } from './ids';
import type { HexCoord } from './coords';
import type { HexCoordSet } from './hexset';

/**
 * Save-schema version. Bumped whenever `GameState`'s serialized shape changes; `save/` migrates
 * older saves forward. It is co-located with `GameState` because it versions this exact shape.
 *   v1 (M1): initial shape.
 *   v2 (M2): `MapState.tiles` added.
 *   v3 (M3): units, cities, research + fog of war (`PlayerState.research`/`exploredTiles`/
 *            `cityNameCursors`), unit `movementRemaining`, and the city economy fields.
 * Later milestones bump it again: civPath + pendingChoice (M5).
 */
export const SAVE_VERSION = 3;

export interface PlayerSetup {
  readonly id: PlayerId;
  readonly civId: CivId;
}

export interface GameSetup {
  readonly seed: string;
  readonly players: readonly PlayerSetup[];
  readonly map?: { readonly width: number; readonly height: number };
}

/**
 * A player's research progress (M3). `currentTechId` is what science accrues toward; `progress` is the
 * science banked into it; `completed` is the set already researched (a plain array — order is research
 * order, which is fine for the hash). Choosing a new tech resets `progress` unless it is the same tech.
 */
export interface ResearchState {
  readonly currentTechId: TechId | null;
  readonly progress: number;
  readonly completed: readonly TechId[];
}

export interface PlayerState {
  readonly id: PlayerId;
  /** Reference into content; the civ currently held. Swapped by `applyCivSwitch` in M5. */
  readonly civId: CivId;
  readonly research: ResearchState;
  /** Fog of war: every tile this player has ever seen. Visible-*now* is derived, never stored (M3). */
  readonly exploredTiles: HexCoordSet;
  /**
   * Per-civ cursor into each civ's `cityNames` pool — the non-destructive name consumption of design
   * §8. Keyed by `CivId` so that after an M5 switch, the new civ draws from its own pool at its own
   * cursor while old cities keep the names they were founded with.
   */
  readonly cityNameCursors: Readonly<Record<CivId, number>>;
  // Deliberately NOT in the M3 skeleton (added later via versioned save migrations, per PLAN §3):
  //   civPath: CivPathEntry[]                (M5)
  //   pendingChoice: PendingChoice | null    (M5, per-player successor choice)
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
  /** Movement points left this turn; reset to the unit type's `movement` at the owner's turn start. */
  readonly movementRemaining: number;
}

/**
 * What a city is currently building. A one-variant union today (units), shaped so buildings/wonders slot
 * in later without a reshape — the same growth pattern as `Command`/`GameEvent`.
 */
export type ProductionItem = { readonly kind: 'unit'; readonly unitTypeId: UnitTypeId };

export interface CityState {
  readonly id: CityId;
  readonly ownerId: PlayerId;
  readonly name: string;
  readonly position: HexCoord;
  readonly population: number;
  /** Food banked toward the next growth (design/M3: yields accrue here, never the yields themselves). */
  readonly foodStored: number;
  readonly production: ProductionItem | null;
  /** Production banked toward `production`; carries over between items. */
  readonly productionStored: number;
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
  /**
   * Monotonic counter minting deterministic entity ids (`u1`, `c1`, …) for units founded/produced and
   * cities founded during play. In state (not a module global) so `replay` reproduces identical ids —
   * a live game and its replayed log must agree down to the id (PLAN §3).
   */
  readonly nextEntityId: number;
}
