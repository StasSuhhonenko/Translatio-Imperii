import { describe, it, expect } from 'vitest';
import { createGame } from '../core/newGame';
import { applyCommand } from '../core/reducer';
import { replay, appendToLog, type CommandLog } from './log';
import { hashState } from './hash';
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

  it('hashState changes when state changes', () => {
    const s0 = createGame(setup);
    const s1 = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' }).state;
    expect(hashState(s1)).not.toBe(hashState(s0));
  });
});
