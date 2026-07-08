import { applyCommand } from '../core/reducer';
import { createGame } from '../core/newGame';
import type { Command } from '../core/commands';
import type { GameState, GameSetup } from '../core/state';

/**
 * An append-only log of *accepted* commands (PLAN §3 invariant 5). Kept as an immutable array; the
 * game setup that seeds a replay is tracked alongside it by callers (the lobby knows both in M9).
 */
export type CommandLog = readonly Command[];

/** Return a new log with `command` appended (non-mutating). */
export function appendToLog(log: CommandLog, command: Command): CommandLog {
  return [...log, command];
}

/**
 * Rebuild game state from a setup + a log of accepted commands. Because `applyCommand` is pure and
 * deterministic, `replay(setup, log)` reconstructs identical state — the basis of the determinism
 * contract, and later of M9's reconnect/resync. The exact code CI exercises from M1 is the code M9
 * relies on.
 */
export function replay(setup: GameSetup, log: CommandLog): GameState {
  return log.reduce<GameState>(
    (state, command) => applyCommand(state, command).state,
    createGame(setup),
  );
}
