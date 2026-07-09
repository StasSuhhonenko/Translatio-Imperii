import { seedRng } from '../rng/rng';
import { generateMap, type GeneratedMap } from '../map/mapgen';
import { SAVE_VERSION, type GameState, type GameSetup } from './state';

/**
 * Build a fresh, deterministic `GameState` from a setup descriptor. The same setup always yields the
 * same initial state — the seeded RNG is derived from `setup.seed`, and map generation threads that
 * RNG — which is the anchor for the determinism contract and for `replay` (PLAN §3). Turn rotation
 * starts at `players[0]`, but no code may rely on that; it is simply where the rotation begins.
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

  return {
    saveVersion: SAVE_VERSION,
    seed: setup.seed,
    rngState: generated.rngState,
    turn: 1,
    currentEraIndex: 0,
    eraTurnCounter: 0,
    map: generated.map,
    players: setup.players.map((p) => ({ id: p.id, civId: p.civId })),
    activePlayerId: setup.players[0]!.id,
    cities: {},
    units: {},
  };
}
