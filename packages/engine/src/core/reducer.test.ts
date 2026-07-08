import { describe, it, expect } from 'vitest';
import { createGame } from './newGame';
import { applyCommand } from './reducer';
import type { GameState } from './state';
import type { CommandRejected } from './events';

/** A two-player game with one unit owned by each player. */
function twoPlayerGame(): GameState {
  const base = createGame({
    seed: 'reducer-seed',
    players: [
      { id: 'p1', civId: 'samo' },
      { id: 'p2', civId: 'samo' },
    ],
  });
  return {
    ...base,
    units: {
      u1: { id: 'u1', ownerId: 'p1', typeId: 'warrior', position: { q: 0, r: 0 } },
      u2: { id: 'u2', ownerId: 'p2', typeId: 'warrior', position: { q: 5, r: 5 } },
    },
  };
}

describe('applyCommand — turn rotation', () => {
  it('rotates the active player and advances the round on wrap', () => {
    const s0 = twoPlayerGame();
    expect(s0.activePlayerId).toBe('p1');
    expect(s0.turn).toBe(1);

    const r1 = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' });
    expect(r1.state.activePlayerId).toBe('p2');
    expect(r1.state.turn).toBe(1);
    expect(r1.events).toContainEqual({ type: 'TurnEnded', playerId: 'p1', turn: 1 });
    expect(r1.events).toContainEqual({ type: 'TurnStarted', playerId: 'p2', turn: 1 });

    const r2 = applyCommand(r1.state, { issuerId: 'p2', type: 'END_TURN' });
    expect(r2.state.activePlayerId).toBe('p1');
    expect(r2.state.turn).toBe(2);
  });

  it('advances the round every END_TURN in a single-player game', () => {
    const s0 = createGame({ seed: 's', players: [{ id: 'solo', civId: 'samo' }] });
    const r = applyCommand(s0, { issuerId: 'solo', type: 'END_TURN' });
    expect(r.state.activePlayerId).toBe('solo');
    expect(r.state.turn).toBe(2);
  });
});

describe('applyCommand — authority (multiplayer-readiness invariant 1)', () => {
  it('rejects a command issued out of turn and leaves state untouched', () => {
    const s0 = twoPlayerGame();
    const command = { issuerId: 'p2', type: 'END_TURN' } as const;
    const res = applyCommand(s0, command);
    expect(res.state).toBe(s0); // same reference: state is untouched
    expect(res.events).toEqual([{ type: 'CommandRejected', reason: 'NOT_YOUR_TURN', command }]);
  });

  it('rejects moving a unit the issuer does not own', () => {
    const s0 = twoPlayerGame();
    const res = applyCommand(s0, {
      issuerId: 'p1',
      type: 'MOVE_UNIT',
      unitId: 'u2',
      path: [{ q: 6, r: 5 }],
    });
    expect(res.state).toBe(s0);
    expect((res.events[0] as CommandRejected).reason).toBe('NOT_YOUR_UNIT');
  });

  it('rejects moving a nonexistent unit', () => {
    const s0 = twoPlayerGame();
    const res = applyCommand(s0, {
      issuerId: 'p1',
      type: 'MOVE_UNIT',
      unitId: 'ghost',
      path: [{ q: 1, r: 1 }],
    });
    expect(res.state).toBe(s0);
    expect((res.events[0] as CommandRejected).reason).toBe('NO_SUCH_UNIT');
  });
});

describe('applyCommand — MOVE_UNIT', () => {
  it('moves a unit the issuer owns to the end of the path', () => {
    const s0 = twoPlayerGame();
    const res = applyCommand(s0, {
      issuerId: 'p1',
      type: 'MOVE_UNIT',
      unitId: 'u1',
      path: [
        { q: 1, r: 0 },
        { q: 2, r: 0 },
      ],
    });
    expect(res.state.units.u1!.position).toEqual({ q: 2, r: 0 });
    expect(res.events).toContainEqual({
      type: 'UnitMoved',
      unitId: 'u1',
      from: { q: 0, r: 0 },
      to: { q: 2, r: 0 },
    });
    // original state is not mutated
    expect(s0.units.u1!.position).toEqual({ q: 0, r: 0 });
  });

  it('rejects an empty path', () => {
    const s0 = twoPlayerGame();
    const res = applyCommand(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'u1', path: [] });
    expect(res.state).toBe(s0);
    expect((res.events[0] as CommandRejected).reason).toBe('EMPTY_PATH');
  });
});
