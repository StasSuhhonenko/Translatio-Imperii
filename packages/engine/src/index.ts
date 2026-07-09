/**
 * Engine public surface (M1).
 *
 * The pure, deterministic core: state + commands + events, the `applyCommand` reducer, the seeded RNG,
 * the log/replay/hash utilities, and save serialization — all under the §3 multiplayer-readiness
 * invariants. No React, no DOM, no I/O (lint-enforced).
 */
export const ENGINE_VERSION = 1 as const;

// --- core: state, commands, events, reducer, setup ---
export type {
  PlayerId,
  UnitId,
  CityId,
  HexCoord,
  GameState,
  PlayerState,
  MapState,
  TileState,
  UnitState,
  CityState,
  GameSetup,
  PlayerSetup,
  Command,
  CommandOf,
  GameEvent,
  CommandRejected,
  TurnEnded,
  TurnStarted,
  UnitMoved,
  CommandRejectionReason,
  ApplyResult,
} from './core';
export { SAVE_VERSION, applyCommand, createGame } from './core';

// --- map: hex math, generation, tile access ---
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
} from './map';

// --- rng: seeded deterministic randomness (state lives in GameState) ---
export type { RngState } from './rng';
export { seedRng, nextUint32, nextFloat, nextInt, Rng } from './rng';

// --- log: command log, replay, state hashing ---
export type { CommandLog } from './log';
export { canonicalStringify, hashState, appendToLog, replay } from './log';

// --- save: serialization + versioned migrations ---
export { serialize, deserialize } from './save';
