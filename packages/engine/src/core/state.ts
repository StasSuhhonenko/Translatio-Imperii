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
 *   v4 (M5): civ-switching — `PlayerState.civPath`/`pendingChoice` and `GameState.injectedCandidates`.
 *            (M4's era system added no fields: `currentEraIndex`/`eraTurnCounter` date from M1.)
 */
export const SAVE_VERSION = 4;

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

/**
 * One civ's tenure in a player's lineage (M5). `toTurn` is `null` for the civ currently held, so the
 * last entry is always the open one and the list alone answers "what has this player been, and when" —
 * the lineage the whole mechanic exists to tell.
 */
export interface CivPathEntry {
  readonly civId: CivId;
  readonly fromTurn: number;
  /** The turn this civ was succeeded, or `null` while it is still held. */
  readonly toTurn: number | null;
}

/**
 * RESERVED SEAM — do not populate (PLAN §5, design §5). What the future recommendation engine attaches
 * to a candidate so the modal can highlight and explain a pick. Its fields belong to that undesigned
 * system (behaviour dimensions, affinity, scoring), so none are declared here: this is deliberately the
 * empty object type. Nothing writes it and nothing reads it in the skeleton; it exists so recommendations
 * arrive as an additive change rather than a reshape of `SuccessionCandidate`.
 */
export type RecommendationInfo = Readonly<Record<string, never>>;

/**
 * One choosable successor, as offered to the succession modal. Candidates are presented **unranked, in
 * sphere-file data order** (design §4) — `recommendation` is the reserved seam above and is always
 * absent in the skeleton.
 */
export interface SuccessionCandidate {
  readonly civId: CivId;
  readonly recommendation?: RecommendationInfo;
}

/**
 * A decision blocking this player (M5). Per-player, never global (PLAN §3 invariant 4): one player
 * deliberating must be representable without blocking the model of anyone else's turn. A one-variant
 * union today, shaped so later blocking choices slot in without a reshape.
 *
 * Candidates are stored rather than recomputed on demand so the offer is fixed at the moment the era
 * ended — which is also what makes saving mid-choice a straight round-trip.
 */
export type PendingChoice = {
  readonly type: 'successor';
  readonly candidates: readonly SuccessionCandidate[];
};

export interface PlayerState {
  readonly id: PlayerId;
  /** Reference into content; the civ currently held. Swapped by `applyCivSwitch` (M5). */
  readonly civId: CivId;
  /**
   * Every civ this player has held, oldest first, including the current one as the open entry
   * (design §6). Switching away leaves only this and the city names behind — there are deliberately
   * no legacy traits (design §7, PLAN §5 scope guard).
   */
  readonly civPath: readonly CivPathEntry[];
  /** Blocks this player's `END_TURN` until resolved; `null` whenever nothing is pending. */
  readonly pendingChoice: PendingChoice | null;
  readonly research: ResearchState;
  /** Fog of war: every tile this player has ever seen. Visible-*now* is derived, never stored (M3). */
  readonly exploredTiles: HexCoordSet;
  /**
   * Per-civ cursor into each civ's `cityNames` pool — the non-destructive name consumption of design
   * §8. Keyed by `CivId` so that after an M5 switch, the new civ draws from its own pool at its own
   * cursor while old cities keep the names they were founded with.
   */
  readonly cityNameCursors: Readonly<Record<CivId, number>>;
  // Deliberately NOT in the skeleton at all (PLAN §5 / design §5 and §7 scope guards): legacyTraits,
  // behaviour profiles, and belief/affinity vectors. They arrive with the recommendation-engine design.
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
  /**
   * RESERVED SEAM — always empty in the skeleton (PLAN §5, design §10). Extra successors offered to a
   * player on top of their graph successors, keyed by player. It is the hook for the still-open
   * forced cross-sphere event question (a Mongol conquest derailing a lineage): such an event would
   * write here, and `SuccessionResolver` already honours it, so answering that design question needs
   * no change to candidate assembly. No event system exists to write it — do not build one.
   */
  readonly injectedCandidates: Readonly<Record<PlayerId, readonly CivId[]>>;
}
