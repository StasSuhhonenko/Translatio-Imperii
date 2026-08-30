import type { CivId, TerrainId, UnitTypeId } from '@historicism/content';
import { offsetToAxial } from '../map/hex';
import { SAVE_VERSION } from '../core/state';
import type {
  CityState,
  GameState,
  MapState,
  PlayerState,
  TileState,
  UnitState,
} from '../core/state';
import type { PlayerId, UnitId, CityId } from '../core/ids';
import type { HexCoord } from '../core/coords';

/**
 * Test fixtures: controlled, fully-known states. Unlike `createGame` (which generates terrain and places
 * starting units from a seed), these let a test pin exact coordinates and terrain so movement, yields,
 * and visibility are checked against hand-computed expectations. Not shipped runtime code — helpers only.
 */

/** A rectangular map of a single terrain, in the engine's odd-r row-major order. */
export function flatMap(width: number, height: number, terrainId: TerrainId = 'grassland'): MapState {
  const tiles: TileState[] = [];
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      tiles.push({ position: offsetToAxial({ col, row }), terrainId });
    }
  }
  return { width, height, tiles };
}

export function mkPlayer(id: PlayerId, civId: CivId, overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id,
    civId,
    civPath: [{ civId, fromTurn: 1, toTurn: null }],
    pendingChoice: null,
    research: { currentTechId: null, progress: 0, completed: [] },
    exploredTiles: {},
    cityNameCursors: {},
    ...overrides,
  };
}

export function mkUnit(
  id: UnitId,
  ownerId: PlayerId,
  typeId: UnitTypeId,
  position: HexCoord,
  movementRemaining = 2,
): UnitState {
  return { id, ownerId, typeId, position, movementRemaining };
}

export function mkCity(
  id: CityId,
  ownerId: PlayerId,
  position: HexCoord,
  overrides: Partial<CityState> = {},
): CityState {
  return {
    id,
    ownerId,
    name: id,
    position,
    population: 1,
    foodStored: 0,
    production: null,
    productionStored: 0,
    ...overrides,
  };
}

export function mkState(overrides: Partial<GameState> = {}): GameState {
  const players = overrides.players ?? [mkPlayer('p1', 'samo')];
  return {
    saveVersion: SAVE_VERSION,
    seed: 'fixture',
    rngState: { a: 1 },
    turn: 1,
    currentEraIndex: 0,
    eraTurnCounter: 0,
    map: flatMap(8, 8),
    players,
    activePlayerId: players[0]!.id,
    cities: {},
    units: {},
    nextEntityId: 1,
    injectedCandidates: {},
    ...overrides,
  };
}

export function indexById<T extends { id: string }>(items: readonly T[]): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item]));
}
