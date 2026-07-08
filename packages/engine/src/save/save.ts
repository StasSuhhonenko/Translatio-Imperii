import { SAVE_VERSION, type GameState } from '../core/state';

export { SAVE_VERSION };

/** Serialize game state to a JSON string. `GameState` is plain data, so this is a straight round-trip. */
export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/**
 * Parse and migrate a saved game to the current `SAVE_VERSION`.
 *
 * The migration scaffold exists from M1 even though only version 1 exists: as later milestones add
 * fields (research + fog of war in M3, civPath + pendingChoice in M5) they bump `SAVE_VERSION` and add
 * one `migrateN` step here, so old saves keep loading. Throws on a corrupt or future-versioned save
 * (a load-time error, not a game-rule violation).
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

  return migrateToCurrent(raw as GameState, version);
}

/**
 * Apply step migrations from `fromVersion` up to `SAVE_VERSION`. Extend as the schema grows, e.g.
 * `if (fromVersion < 2) { state = migrateV1toV2(state); }`. Only v1 exists in M1, so `fromVersion` is
 * always current and there is nothing to upgrade yet.
 */
function migrateToCurrent(state: GameState, fromVersion: number): GameState {
  if (fromVersion !== SAVE_VERSION) {
    throw new Error(`No migration path from save version ${fromVersion} to ${SAVE_VERSION}.`);
  }
  return state;
}
