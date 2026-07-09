import { describe, it, expect } from 'vitest';
import { serialize, deserialize, SAVE_VERSION } from './save';
import { createGame } from '../core/newGame';
import { applyCommand } from '../core/reducer';
import type { GameState } from '../core/state';

/** A game advanced a couple of turns, with a unit, so it is not the trivial initial state. */
function sampleState(): GameState {
  const base = createGame({
    seed: 'save-seed',
    players: [
      { id: 'p1', civId: 'samo' },
      { id: 'p2', civId: 'rus' },
    ],
  });
  const withUnit: GameState = {
    ...base,
    units: { u1: { id: 'u1', ownerId: 'p1', typeId: 'settler', position: { q: 2, r: 3 } } },
  };
  const afterP1 = applyCommand(withUnit, { issuerId: 'p1', type: 'END_TURN' }).state;
  return applyCommand(afterP1, { issuerId: 'p2', type: 'END_TURN' }).state;
}

describe('save serialization', () => {
  it('stamps the current save version', () => {
    expect(sampleState().saveVersion).toBe(SAVE_VERSION);
  });

  it('round-trips byte-identically (serialize → deserialize → serialize)', () => {
    const json = serialize(sampleState());
    expect(serialize(deserialize(json))).toBe(json);
  });

  it('restores a deeply-equal state', () => {
    const state = sampleState();
    expect(deserialize(serialize(state))).toEqual(state);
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
      players: [],
      turn: 1,
    });
    const loaded = deserialize(v1);
    expect(loaded.saveVersion).toBe(2);
    expect(loaded.map.tiles).toEqual([]);
  });
});
