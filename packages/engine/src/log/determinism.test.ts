import { describe, it, expect } from 'vitest';
import { createGame } from '../core/newGame';
import { applyCommand } from '../core/reducer';
import { replay, appendToLog, type CommandLog } from './log';
import { hashState } from './hash';
import { eraAt } from '../era/eras';
import type { GameSetup } from '../core/state';
import type { Command } from '../core/commands';

const setup: GameSetup = {
  seed: 'determinism-seed',
  players: [
    { id: 'p1', civId: 'samo' },
    { id: 'p2', civId: 'moravia' },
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
   * M4: an era transition is a state change the engine makes *on its own* during END_TURN, not one a
   * command names. Replay therefore has to re-derive it at exactly the same turn — the property M9's
   * desync detection leans on — so the contract is tested across a boundary, not just within an era.
   */
  it('replays an era transition to an identical hash', () => {
    const rounds = eraAt(0)!.lengthInTurns;
    const throughAnEra: Command[] = Array.from({ length: rounds * setup.players.length }, (_u, i) => ({
      issuerId: i % 2 === 0 ? 'p1' : 'p2',
      type: 'END_TURN',
    }));

    const final = replay(setup, throughAnEra);
    expect(final.currentEraIndex).toBe(1); // the boundary really was crossed
    expect(final.eraTurnCounter).toBe(0);
    expect(hashState(replay(setup, throughAnEra))).toBe(hashState(final));
  });

  it('hashState changes when state changes', () => {
    const s0 = createGame(setup);
    const s1 = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' }).state;
    expect(hashState(s1)).not.toBe(hashState(s0));
  });
});
