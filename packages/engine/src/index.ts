/**
 * Engine public surface (through M5).
 *
 * The pure, deterministic core: state + commands + events, the `applyCommand` reducer, the seeded RNG,
 * the log/replay/hash utilities, save serialization, and the gameplay systems — map/pathfinding, unit
 * movement, city economy, tech research, fog-of-war visibility, the era system, and civ-switching —
 * all under the §3 multiplayer-readiness invariants. No React, no DOM, no I/O (lint-enforced).
 */
export const ENGINE_VERSION = 5 as const;

// --- core: state, commands, events, reducer, setup ---
export type {
  PlayerId,
  UnitId,
  CityId,
  HexCoord,
  HexKey,
  HexCoordSet,
  GameState,
  PlayerState,
  ResearchState,
  MapState,
  TileState,
  UnitState,
  CityState,
  ProductionItem,
  CivPathEntry,
  RecommendationInfo,
  SuccessionCandidate,
  PendingChoice,
  GameSetup,
  PlayerSetup,
  Command,
  CommandOf,
  GameEvent,
  CommandRejected,
  TurnEnded,
  TurnStarted,
  UnitMoved,
  CityFounded,
  CityGrew,
  UnitProduced,
  TechResearched,
  EraEnded,
  CivSwitched,
  CommandRejectionReason,
  ApplyResult,
} from './core';
export {
  SAVE_VERSION,
  applyCommand,
  createGame,
  hexKey,
  parseHexKey,
  hexSetHas,
  hexSetAdd,
  hexSetUnion,
  hexSetCoords,
  EMPTY_HEX_SET,
} from './core';

// --- map: hex math, generation, tile access, pathfinding ---
export type { Point, OffsetCoord, GeneratedMap } from './map';
export {
  axialAdd,
  axialEquals,
  neighbors,
  axialDistance,
  hexesInRange,
  axialRound,
  axialToPixel,
  pixelToAxial,
  axialToOffset,
  offsetToAxial,
  range,
  inBounds,
  tileAt,
  generateMap,
  findPath,
  enterCost,
  isPassable,
} from './map';

// --- units: movement + A*-driven resolution ---
export { unitMovement, resolveMovement, type MovementResult } from './units';

// --- cities: read-time yields, growth, production, founding ---
export {
  WORK_RADIUS,
  workedTiles,
  cityYields,
  GROWTH_BASE,
  GROWTH_PER_POP,
  foodToGrow,
  tickCity,
  playerScienceIncome,
  hasCityAt,
  canFoundCityAt,
  cityNameFor,
  type CityTick,
} from './cities';

// --- tech: research progression ---
export {
  techCost,
  isTechCompleted,
  prerequisitesMet,
  isTechAvailable,
  availableTechs,
  advanceResearch,
  type ResearchAdvance,
} from './tech';

// --- era: era table lookups + the swappable era-end trigger ---
export {
  eraCount,
  eraAt,
  isFinalEra,
  applyEraEnd,
  FixedTurnsEraEndRule,
  defaultEraEndRule,
  type EraEndRule,
  type EraEndResult,
} from './era';

// --- succession: candidate resolution + the civ transition (no scoring — PLAN §5) ---
export {
  SuccessionResolver,
  defaultSuccessionResolver,
  openSuccessionChoices,
  applyCivSwitch,
  type SuccessionResult,
} from './succession';

// --- visibility: fog of war (per-player, deterministic, serialized) ---
export {
  CITY_SIGHT_RANGE,
  computeVisibleTiles,
  accumulateExplored,
  hasSightOf,
} from './visibility';

// --- rng: seeded deterministic randomness (state lives in GameState) ---
export type { RngState } from './rng';
export { seedRng, nextUint32, nextFloat, nextInt, Rng } from './rng';

// --- log: command log, replay, state hashing ---
export type { CommandLog } from './log';
export { canonicalStringify, hashState, appendToLog, replay } from './log';

// --- save: serialization + versioned migrations ---
export { serialize, deserialize } from './save';
