import { SAVE_VERSION, type GameState } from '../core/state';

export { SAVE_VERSION };

/** Serialize game state to a JSON string. `GameState` is plain data, so this is a straight round-trip. */
export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/**
 * Parse and migrate a saved game to the current `SAVE_VERSION`.
 *
 * The migration chain upgrades one version at a time, so old saves keep loading as the schema grows
 * (research + fog of war in M3, civPath + pendingChoice in M5 will each add a step). Throws on a
 * corrupt or future-versioned save (a load-time error, not a game-rule violation).
 */
export function deserialize(json: string): GameState {
  const raw = JSON.parse(json) as { readonly saveVersion?: unknown };
  const version = typeof raw.saveVersion === 'number' ? raw.saveVersion : 0;

  if (version < 1) {
    throw new Error(`Save is missing a recognized saveVersion (got ${String(raw.saveVersion)}).`);
  }
  if (version > SAVE_VERSION) {
    throw new Error(`Save version ${version} is newer than supported version ${SAVE_VERSION}.`);
  }

  return migrateToCurrent(raw as Record<string, unknown>, version);
}

function migrateToCurrent(raw: Record<string, unknown>, fromVersion: number): GameState {
  let state = raw;
  let version = fromVersion;

  if (version < 2) {
    state = migrateV1toV2(state);
    version = 2;
  }

  if (version !== SAVE_VERSION) {
    throw new Error(`No migration path from save version ${fromVersion} to ${SAVE_VERSION}.`);
  }
  return state as unknown as GameState;
}

/** v1 → v2: `MapState.tiles` was introduced in M2; old maps become empty tile arrays. */
function migrateV1toV2(state: Record<string, unknown>): Record<string, unknown> {
  const map = (state.map ?? {}) as Record<string, unknown>;
  const tiles = Array.isArray(map.tiles) ? map.tiles : [];
  return { ...state, saveVersion: 2, map: { ...map, tiles } };
}
