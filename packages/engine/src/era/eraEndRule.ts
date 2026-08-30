import type { GameState } from '../core/state';
import { eraAt, isFinalEra } from './eras';

/**
 * The era-end trigger, behind an interface on purpose (design §9). The skeleton rule is deliberately
 * dumb; the planned v2 — era ends when N era-techs are researched, or a hybrid using the turn count as
 * a ceiling — is a new implementation of this interface and nothing else. Keeping the trigger here
 * means the transition flow (`applyEraEnd`) never learns *why* an era ended.
 *
 * A rule is a pure predicate over state: no clock, no RNG of its own, nothing outside `GameState`.
 * That is what keeps `replay` reproducing era transitions at exactly the same turns.
 */
export interface EraEndRule {
  /** Whether the era in progress ends now. Evaluated during `END_TURN`, after the round advances. */
  shouldEndEra(state: GameState): boolean;
}

/**
 * Skeleton rule: an era lasts `lengthInTurns` rounds, declared per era in content. `eraTurnCounter`
 * counts rounds elapsed in the current era and resets on each transition, so the comparison is a
 * plain "has this era had its allotted rounds yet".
 */
export class FixedTurnsEraEndRule implements EraEndRule {
  shouldEndEra(state: GameState): boolean {
    if (isFinalEra(state.currentEraIndex)) {
      return false;
    }
    const era = eraAt(state.currentEraIndex);
    if (era === undefined) {
      return false;
    }
    return state.eraTurnCounter >= era.lengthInTurns;
  }
}

/** The rule the reducer uses. A module constant, never state — behaviour is not serialized (PLAN §3). */
export const defaultEraEndRule: EraEndRule = new FixedTurnsEraEndRule();
