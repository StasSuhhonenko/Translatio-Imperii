import { describe, it, expect } from 'vitest';
import { serialize, deserialize, SAVE_VERSION } from './save';
import { createGame } from '../core/newGame';
import { applyCommand } from '../core/reducer';
import type { GameState } from '../core/state';

/** A generated game advanced a couple of turns, so it exercises units, fog of war, and rotation. */
function sampleState(): GameState {
  const base = createGame({
    seed: 'save-seed',
    players: [
      { id: 'p1', civId: 'samo' },
      { id: 'p2', civId: 'rus' },
    ],
    map: { width: 12, height: 10 },
  });
  const afterP1 = applyCommand(base, { issuerId: 'p1', type: 'END_TURN' }).state;
  return applyCommand(afterP1, { issuerId: 'p2', type: 'END_TURN' }).state;
}

describe('save serialization', () => {
  it('stamps the current save version', () => {
    expect(sampleState().saveVersion).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBe(4);
  });

  it('round-trips byte-identically (serialize → deserialize → serialize)', () => {
    const json = serialize(sampleState());
    expect(serialize(deserialize(json))).toBe(json);
  });

  it('restores a deeply-equal state', () => {
    const state = sampleState();
    expect(deserialize(serialize(state))).toEqual(state);
  });

  it('preserves the era across save/load (M4 acceptance)', () => {
    // Mid-era, not at a boundary: both the index and the progress into it must come back.
    const midEra: GameState = { ...sampleState(), currentEraIndex: 1, eraTurnCounter: 7 };
    const loaded = deserialize(serialize(midEra));
    expect(loaded.currentEraIndex).toBe(1);
    expect(loaded.eraTurnCounter).toBe(7);
  });

  it('preserves fog-of-war explored tiles across save/load', () => {
    const state = sampleState();
    const explored = state.players[0]!.exploredTiles;
    expect(Object.keys(explored).length).toBeGreaterThan(0);
    expect(deserialize(serialize(state)).players[0]!.exploredTiles).toEqual(explored);
  });

  it('rejects a save with no recognized version', () => {
    expect(() => deserialize(JSON.stringify({ notASave: true }))).toThrow();
  });

  it('rejects a save from a newer version', () => {
    const future: GameState = { ...sampleState(), saveVersion: SAVE_VERSION + 1 };
    expect(() => deserialize(serialize(future))).toThrow();
  });

  it('migrates a v1 save (pre-tiles map) up to the current version', () => {
    const v1 = JSON.stringify({
      saveVersion: 1,
      seed: 's',
      map: { width: 3, height: 2 },
      players: [{ id: 'p1', civId: 'samo' }],
      turn: 1,
    });
    const loaded = deserialize(v1);
    expect(loaded.saveVersion).toBe(SAVE_VERSION);
    expect(loaded.map.tiles).toEqual([]);
  });

  it('migrates a v2 save (pre-M3) — backfilling research, fog, and economy fields', () => {
    const v2 = JSON.stringify({
      saveVersion: 2,
      seed: 's',
      rngState: { a: 1 },
      turn: 3,
      currentEraIndex: 0,
      eraTurnCounter: 2,
      map: { width: 3, height: 2, tiles: [] },
      players: [{ id: 'p1', civId: 'samo' }],
      activePlayerId: 'p1',
      cities: {},
      units: { u1: { id: 'u1', ownerId: 'p1', typeId: 'warrior', position: { q: 0, r: 0 } } },
    });
    const loaded = deserialize(v2);
    expect(loaded.saveVersion).toBe(SAVE_VERSION);
    expect(loaded.players[0]!.research).toEqual({ currentTechId: null, progress: 0, completed: [] });
    expect(loaded.players[0]!.exploredTiles).toEqual({});
    expect(loaded.players[0]!.cityNameCursors).toEqual({});
    expect(loaded.units.u1!.movementRemaining).toBe(0);
    expect(loaded.nextEntityId).toBe(2);
  });
});
