import { produce } from 'immer';
import type { GameState } from '../core/state';
import type { GameEvent } from '../core/events';
import { defaultEraEndRule, type EraEndRule } from './eraEndRule';

export interface EraEndResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

/**
 * The era transition (design §6 step 1): if the rule says the era is over, advance `currentEraIndex`,
 * restart `eraTurnCounter`, and report it as an `EraEnded` event. Otherwise state is returned by
 * reference and no event is emitted.
 *
 * Called from `END_TURN` after the round has advanced, so it can only fire on a round boundary — every
 * player lives in the same era, and a two-player game transitions once, not once per player.
 *
 * M5 hangs the rest of the flow off this same `EraEnded`: setting each player's `pendingChoice` and
 * blocking their `END_TURN` until `CHOOSE_SUCCESSOR` arrives. The `rule` parameter defaults to the
 * skeleton rule and exists so tests (and a future v2 trigger) can substitute one without a state field.
 */
export function applyEraEnd(state: GameState, rule: EraEndRule = defaultEraEndRule): EraEndResult {
  if (!rule.shouldEndEra(state)) {
    return { state, events: [] };
  }

  const endedEraIndex = state.currentEraIndex;
  const next = produce(state, (draft) => {
    draft.currentEraIndex += 1;
    draft.eraTurnCounter = 0;
  });

  return {
    state: next,
    events: [
      {
        type: 'EraEnded',
        endedEraIndex,
        newEraIndex: next.currentEraIndex,
        turn: next.turn,
      },
    ],
  };
}
