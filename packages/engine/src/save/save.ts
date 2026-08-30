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
 * (research + fog of war in M3, civPath + pendingChoice in M5). Throws on a corrupt or
 * future-versioned save (a load-time error, not a game-rule violation).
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
  if (version < 3) {
    state = migrateV2toV3(state);
    version = 3;
  }
  if (version < 4) {
    state = migrateV3toV4(state);
    version = 4;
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

/**
 * v2 → v3 (M3): units gain `movementRemaining`, cities gain the economy fields, and each player gains
 * `research`, `exploredTiles`, and `cityNameCursors`. Old saves predate FOUND_CITY/units-in-play, so the
 * defaults are the natural empties; a v2 unit (only tests injected any) is stopped for the turn.
 */
function migrateV2toV3(state: Record<string, unknown>): Record<string, unknown> {
  const players = asArray(state.players).map((p) => ({
    ...(p as Record<string, unknown>),
    research: { currentTechId: null, progress: 0, completed: [] },
    exploredTiles: {},
    cityNameCursors: {},
  }));
  const units = mapValues(state.units, (u) => ({ ...u, movementRemaining: 0 }));
  const cities = mapValues(state.cities, (c) => ({
    ...c,
    population: 1,
    foodStored: 0,
    production: null,
    productionStored: 0,
  }));
  const nextEntityId = Object.keys(units).length + Object.keys(cities).length + 1;
  return { ...state, saveVersion: 3, players, units, cities, nextEntityId };
}

/**
 * v3 → v4 (M5): civ-switching. Each player gains `civPath` and `pendingChoice`, and the state gains the
 * `injectedCandidates` seam. A v3 save predates switching entirely, so its player has held its civ since
 * turn 1 — that is exactly one open `civPath` entry — and can have nothing pending.
 */
function migrateV3toV4(state: Record<string, unknown>): Record<string, unknown> {
  const players = asArray(state.players).map((p) => {
    const player = p as Record<string, unknown>;
    return {
      ...player,
      civPath: [{ civId: player.civId, fromTurn: 1, toTurn: null }],
      pendingChoice: null,
    };
  });
  return { ...state, saveVersion: 4, players, injectedCandidates: {} };
}

function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Map over a `Record<id, object>` value-by-value, preserving keys. */
function mapValues(
  value: unknown,
  fn: (entry: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown> {
  const record = (value ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => [key, fn(entry as Record<string, unknown>)]),
  );
}
