import { produce, castDraft } from 'immer';
import type { GameState } from '../core/state';
import type { GameEvent } from '../core/events';
import type { PlayerId } from '../core/ids';
import type { CivId } from '@historicism/content';
import { defaultSuccessionResolver, type SuccessionResolver } from './resolver';

export interface SuccessionResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

/**
 * Open the succession choice for every player who has one (design §6 step 1). Called from `END_TURN`
 * immediately after the era advanced, so `state.currentEraIndex` is already the new era and candidates
 * are the civs playable in it.
 *
 * A player with no candidates is simply left alone — they keep their civ and their `END_TURN` is never
 * blocked. No event is emitted here: `EraEnded` has already reported the transition, and `pendingChoice`
 * is state the UI reads, not news.
 */
export function openSuccessionChoices(
  state: GameState,
  resolver: SuccessionResolver = defaultSuccessionResolver,
): GameState {
  return produce(state, (draft) => {
    draft.players.forEach((player) => {
      const candidates = resolver.getCandidates(state, player.id);
      if (candidates.length === 0) {
        return;
      }
      player.pendingChoice = castDraft({ type: 'successor' as const, candidates });
    });
  });
}

/**
 * Apply a chosen succession (design §6 step 5): close the outgoing civ's tenure in `civPath`, open the
 * successor's, swap `civId`, and clear the choice that was blocking this player.
 *
 * What deliberately does NOT happen here: no yields are recomputed and nothing is re-stamped onto
 * cities. Yields read civ traits at computation time (design §7), so the swap re-prices the empire for
 * free; and existing cities keep the names they were founded with, while `cityNameCursors` is keyed by
 * civ so the successor draws from its own pool at its own cursor (design §8). No legacy traits carry
 * over — that is the §7 scope guard, not an omission.
 *
 * Callers validate the choice; this applies it.
 */
export function applyCivSwitch(state: GameState, playerId: PlayerId, civId: CivId): SuccessionResult {
  const player = state.players.find((p) => p.id === playerId);
  if (player === undefined) {
    return { state, events: [] };
  }

  const fromCivId = player.civId;
  const next = produce(state, (draft) => {
    const p = draft.players.find((pp) => pp.id === playerId)!;
    const open = p.civPath[p.civPath.length - 1];
    if (open !== undefined && open.toTurn === null) {
      open.toTurn = state.turn;
    }
    p.civPath.push({ civId, fromTurn: state.turn, toTurn: null });
    p.civId = civId;
    p.pendingChoice = null;
  });

  return {
    state: next,
    events: [
      {
        type: 'CivSwitched',
        playerId,
        fromCivId,
        toCivId: civId,
        eraIndex: state.currentEraIndex,
        turn: state.turn,
      },
    ],
  };
}
