import type { UnitTypeId } from '@historicism/content';
import { seedRng } from '../rng/rng';
import { generateMap, type GeneratedMap } from '../map/mapgen';
import { isPassable } from '../map/pathfinding';
import { unitMovement } from '../units/movement';
import { accumulateExplored } from '../visibility/visibility';
import { SAVE_VERSION, type GameState, type GameSetup, type UnitState } from './state';
import type { HexCoord } from './coords';
import type { UnitId } from './ids';

/** The units each player starts with — the seed of the sandbox loop (settle, scout, defend). */
const STARTING_UNITS: readonly UnitTypeId[] = ['settler', 'warrior', 'scout'];

/**
 * Choose a deterministic, spread-out land start tile per player: walk the passable tiles in storage
 * order and hand player `i` the one at fraction `(i+1)/(n+1)` through the list. Deterministic and
 * dependency-free — good enough for the skeleton; real start-position balancing is later content/AI work.
 */
function chooseStartTiles(map: GameState['map'], playerCount: number): (HexCoord | undefined)[] {
  const passable = map.tiles.map((t) => t.position).filter((hex) => isPassable(map, hex));
  if (passable.length === 0) {
    return Array.from({ length: playerCount }, () => undefined);
  }
  return Array.from({ length: playerCount }, (_unused, i) => {
    const index = Math.floor(((i + 1) / (playerCount + 1)) * passable.length);
    return passable[Math.min(index, passable.length - 1)];
  });
}

/**
 * Build a fresh, deterministic `GameState` from a setup descriptor. The same setup always yields the
 * same initial state — the seeded RNG is derived from `setup.seed`, map generation threads that RNG,
 * and start placement/id minting are pure functions of the result — which anchors the determinism
 * contract and `replay` (PLAN §3). Turn rotation starts at `players[0]`, but no code may rely on that.
 *
 * Throws only on an invalid *setup* (a programming error, not a game-rule violation).
 */
export function createGame(setup: GameSetup): GameState {
  if (setup.players.length === 0) {
    throw new Error('createGame requires at least one player.');
  }

  const size = setup.map ?? { width: 0, height: 0 };
  const seeded = seedRng(setup.seed);
  const generated: GeneratedMap =
    size.width > 0 && size.height > 0
      ? generateMap(seeded, size.width, size.height)
      : { map: { width: size.width, height: size.height, tiles: [] }, rngState: seeded };

  const startTiles = chooseStartTiles(generated.map, setup.players.length);
  const units: Record<UnitId, UnitState> = {};
  let nextEntityId = 1;
  setup.players.forEach((player, i) => {
    const start = startTiles[i];
    if (start === undefined) {
      return;
    }
    STARTING_UNITS.forEach((typeId) => {
      const id = `u${nextEntityId}`;
      nextEntityId += 1;
      units[id] = {
        id,
        ownerId: player.id,
        typeId,
        position: start,
        movementRemaining: unitMovement(typeId),
      };
    });
  });

  const seeded_state: GameState = {
    saveVersion: SAVE_VERSION,
    seed: setup.seed,
    rngState: generated.rngState,
    turn: 1,
    currentEraIndex: 0,
    eraTurnCounter: 0,
    map: generated.map,
    players: setup.players.map((p) => ({
      id: p.id,
      civId: p.civId,
      // The lineage opens with the starting civ, held since turn 1 and not yet succeeded (M5).
      civPath: [{ civId: p.civId, fromTurn: 1, toTurn: null }],
      pendingChoice: null,
      research: { currentTechId: null, progress: 0, completed: [] },
      exploredTiles: {},
      cityNameCursors: {},
    })),
    activePlayerId: setup.players[0]!.id,
    cities: {},
    units,
    nextEntityId,
    injectedCandidates: {},
  };

  // Seed each player's fog of war from their starting units' sight.
  return {
    ...seeded_state,
    players: seeded_state.players.map((player) => ({
      ...player,
      exploredTiles: accumulateExplored(seeded_state, player.id),
    })),
  };
}
