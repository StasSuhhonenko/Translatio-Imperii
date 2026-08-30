import { describe, it, expect } from 'vitest';
import { createGame } from '../core/newGame';
import { applyCommand } from '../core/reducer';
import { replay, appendToLog, type CommandLog } from './log';
import { hashState } from './hash';
import { eraAt } from '../era/eras';
import type { GameSetup } from '../core/state';
import type { Command } from '../core/commands';
import type { GameEvent } from '../core/events';

/**
 * Both players start on an era-0 civ, as a real game start does. (A player parked on a later-era civ
 * simply has no successor when era 0 ends — correct, but it would make the switch-replay test below
 * assert on an artifact of the fixture rather than on the contract.)
 */
const setup: GameSetup = {
  seed: 'determinism-seed',
  players: [
    { id: 'p1', civId: 'samo' },
    { id: 'p2', civId: 'samo' },
  ],
};

/** Valid, turn-bound commands that alternate issuers, so every one is accepted. */
const commands: readonly Command[] = [
  { issuerId: 'p1', type: 'END_TURN' },
  { issuerId: 'p2', type: 'END_TURN' },
  { issuerId: 'p1', type: 'END_TURN' },
  { issuerId: 'p2', type: 'END_TURN' },
];

describe('determinism contract (expressed via the log module)', () => {
  it('replay(setup, log) twice yields identical state hashes', () => {
    const h1 = hashState(replay(setup, commands));
    const h2 = hashState(replay(setup, commands));
    expect(h1).toBe(h2);
  });

  it('replay reconstructs the same state a live run produced', () => {
    let state = createGame(setup);
    let log: CommandLog = [];
    commands.forEach((command) => {
      const result = applyCommand(state, command);
      expect(result.events.some((e) => e.type === 'CommandRejected')).toBe(false);
      state = result.state;
      log = appendToLog(log, command);
    });
    expect(hashState(replay(setup, log))).toBe(hashState(state));
  });

  /**
   * M4/M5: an era transition — and the successor choice it opens — is a state change the engine makes
   * *on its own* during END_TURN, not one a command names. Replay therefore has to re-derive it at
   * exactly the same turn, and then apply the recorded `CHOOSE_SUCCESSOR` against the same candidate
   * list. That is the property M9's desync detection leans on, so the contract is tested across an era
   * boundary and a civ switch, not just within a single era.
   */
  it('replays an era transition and the civ switch it opens to an identical hash', () => {
    const rounds = eraAt(0)!.lengthInTurns;
    const perRound = setup.players.length;
    let state = createGame(setup);
    let log: CommandLog = [];
    const events: GameEvent[] = [];

    // A full era, plus one round for each player to resolve the succession it opens.
    Array.from({ length: rounds * perRound + perRound }).forEach(() => {
      const pending = state.players.find((p) => p.id === state.activePlayerId)!.pendingChoice;
      if (pending !== null) {
        const choice: Command = {
          issuerId: state.activePlayerId,
          type: 'CHOOSE_SUCCESSOR',
          civId: pending.candidates[0]!.civId,
        };
        const chosen = applyCommand(state, choice);
        state = chosen.state;
        log = appendToLog(log, choice);
        events.push(...chosen.events);
      }

      const endTurn: Command = { issuerId: state.activePlayerId, type: 'END_TURN' };
      const result = applyCommand(state, endTurn);
      expect(result.events.some((e) => e.type === 'CommandRejected')).toBe(false);
      state = result.state;
      log = appendToLog(log, endTurn);
      events.push(...result.events);
    });

    expect(state.currentEraIndex).toBe(1); // the boundary really was crossed
    expect(events.filter((e) => e.type === 'CivSwitched')).toHaveLength(perRound);
    expect(hashState(replay(setup, log))).toBe(hashState(state));
  });

  it('hashState changes when state changes', () => {
    const s0 = createGame(setup);
    const s1 = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' }).state;
    expect(hashState(s1)).not.toBe(hashState(s0));
  });
});
