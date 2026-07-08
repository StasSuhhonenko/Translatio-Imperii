import { produce } from 'immer';
import type { GameState } from './state';
import type { Command, CommandOf } from './commands';
import type { GameEvent, CommandRejectionReason } from './events';
import type { PlayerId } from './ids';

export interface ApplyResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

/** Build a rejection result: state is returned UNCHANGED (same reference) plus a `CommandRejected`. */
function rejected(state: GameState, command: Command, reason: CommandRejectionReason): ApplyResult {
  return { state, events: [{ type: 'CommandRejected', reason, command }] };
}

function activeIndex(state: GameState): number {
  return state.players.findIndex((p) => p.id === state.activePlayerId);
}

/**
 * The one and only state transition (PLAN §3). Pure: same `(state, command)` ⇒ same result, with no
 * I/O and no hidden clock. Invalid commands leave state untouched and yield a `CommandRejected` event
 * — the engine never throws for game-rule violations.
 *
 * Authority (PLAN §3 invariant 1): every M1 command is turn-bound, so the issuer must be the active
 * player; unit commands additionally require the issuer to own the unit. In single-player these checks
 * are trivially satisfied — they exist so the M9 server gets authorization for free.
 */
export function applyCommand(state: GameState, command: Command): ApplyResult {
  if (command.issuerId !== state.activePlayerId) {
    return rejected(state, command, 'NOT_YOUR_TURN');
  }

  switch (command.type) {
    case 'END_TURN':
      return endTurn(state, command.issuerId);
    case 'MOVE_UNIT':
      return moveUnit(state, command);
  }
}

/** Rotate `activePlayerId` through `players[]`; a wrap back to the first player advances the round. */
function endTurn(state: GameState, issuerId: PlayerId): ApplyResult {
  const playerCount = state.players.length;
  const nextIdx = (activeIndex(state) + 1) % playerCount;
  const wraps = nextIdx === 0;
  const newActiveId = state.players[nextIdx]!.id;
  const finishedTurn = state.turn;

  const next = produce(state, (draft) => {
    draft.activePlayerId = newActiveId;
    if (wraps) {
      draft.turn += 1;
      draft.eraTurnCounter += 1;
    }
  });

  return {
    state: next,
    events: [
      { type: 'TurnEnded', playerId: issuerId, turn: finishedTurn },
      { type: 'TurnStarted', playerId: newActiveId, turn: next.turn },
    ],
  };
}

/**
 * M1 movement: validate authority and set the unit to the path's end. Per-terrain movement cost,
 * A* path validity, and visibility checks arrive in M3; the authority checks here are reused as-is.
 */
function moveUnit(state: GameState, command: CommandOf<'MOVE_UNIT'>): ApplyResult {
  const unit = state.units[command.unitId];
  if (unit === undefined) {
    return rejected(state, command, 'NO_SUCH_UNIT');
  }
  if (unit.ownerId !== command.issuerId) {
    return rejected(state, command, 'NOT_YOUR_UNIT');
  }
  if (command.path.length === 0) {
    return rejected(state, command, 'EMPTY_PATH');
  }

  const from = unit.position;
  const to = command.path[command.path.length - 1]!;
  const next = produce(state, (draft) => {
    draft.units[command.unitId]!.position = to;
  });

  return { state: next, events: [{ type: 'UnitMoved', unitId: command.unitId, from, to }] };
}
