import { describe, it, expect } from 'vitest';
import { applyCommand } from '../core/reducer';
import { mkState, mkPlayer } from '../testing/fixtures';
import { eraAt, eraCount, isFinalEra } from './eras';
import { FixedTurnsEraEndRule, type EraEndRule } from './eraEndRule';
import { applyEraEnd } from './transition';
import type { GameState } from '../core/state';
import type { GameEvent, EraEnded } from '../core/events';

/**
 * M4 acceptance: playing N turns fires `EraEnded` exactly once per era, and the era survives save/load
 * (the round-trip half lives in save/save.test.ts).
 *
 * Lengths are read from content rather than hardcoded, so tuning the era table retunes the tests with
 * it — the assertions are about the *rule*, not about "15".
 */

const FINAL_ERA = eraCount() - 1;
const eraLength = (index: number): number => eraAt(index)!.lengthInTurns;

/**
 * End `count` consecutive player-turns, always issued by whoever is active.
 *
 * From M5 an era transition opens a successor choice that blocks `END_TURN`, so the active player's
 * pending choice is resolved first, always taking the first candidate. These tests are about *when*
 * eras turn over, not about which successor is picked — the choice itself is covered in
 * succession/succession.test.ts.
 */
function endTurns(start: GameState, count: number): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  let state = start;
  Array.from({ length: count }).forEach(() => {
    const pending = state.players.find((p) => p.id === state.activePlayerId)!.pendingChoice;
    if (pending !== null) {
      const chosen = applyCommand(state, {
        issuerId: state.activePlayerId,
        type: 'CHOOSE_SUCCESSOR',
        civId: pending.candidates[0]!.civId,
      });
      state = chosen.state;
      events.push(...chosen.events);
    }
    const result = applyCommand(state, { issuerId: state.activePlayerId, type: 'END_TURN' });
    state = result.state;
    events.push(...result.events);
  });
  return { state, events };
}

const eraEndings = (events: readonly GameEvent[]): EraEnded[] =>
  events.filter((e): e is EraEnded => e.type === 'EraEnded');

describe('era table', () => {
  it('declares at least one era and marks only the last one final', () => {
    expect(eraCount()).toBeGreaterThan(0);
    expect(isFinalEra(FINAL_ERA)).toBe(true);
    expect(isFinalEra(FINAL_ERA - 1)).toBe(false);
  });

  it('treats an index past the table as final, so a malformed state cannot advance forever', () => {
    expect(isFinalEra(FINAL_ERA + 5)).toBe(true);
  });

  it('covers every era a civ is authored for (each CivDef.eraIndex addresses a real era)', () => {
    // The full graph check is M6's validate-content.ts; this is the era half of it, cheap and now.
    expect(eraAt(0)).toBeDefined();
    expect(eraAt(FINAL_ERA)).toBeDefined();
  });
});

describe('FixedTurnsEraEndRule', () => {
  const rule = new FixedTurnsEraEndRule();

  it('ends the era only once the era has had its allotted rounds', () => {
    const short = eraLength(0) - 1;
    expect(rule.shouldEndEra(mkState({ currentEraIndex: 0, eraTurnCounter: short }))).toBe(false);
    expect(rule.shouldEndEra(mkState({ currentEraIndex: 0, eraTurnCounter: eraLength(0) }))).toBe(true);
  });

  it('never ends the final era, however long it runs (design §6)', () => {
    const state = mkState({ currentEraIndex: FINAL_ERA, eraTurnCounter: eraLength(FINAL_ERA) * 10 });
    expect(rule.shouldEndEra(state)).toBe(false);
  });
});

describe('applyEraEnd', () => {
  it('returns state by reference and no events when the era is not over', () => {
    const s0 = mkState();
    const result = applyEraEnd(s0);
    expect(result.state).toBe(s0);
    expect(result.events).toEqual([]);
  });

  it('advances the era and restarts the counter when it is', () => {
    const s0 = mkState({ currentEraIndex: 0, eraTurnCounter: eraLength(0), turn: 42 });
    const result = applyEraEnd(s0);
    expect(result.state.currentEraIndex).toBe(1);
    expect(result.state.eraTurnCounter).toBe(0);
    expect(result.events).toEqual([
      { type: 'EraEnded', endedEraIndex: 0, newEraIndex: 1, turn: 42 },
    ]);
    expect(s0.currentEraIndex).toBe(0); // original untouched
  });

  it('accepts a substituted rule — the seam the v2 research-threshold trigger plugs into', () => {
    const always: EraEndRule = { shouldEndEra: () => true };
    const never: EraEndRule = { shouldEndEra: () => false };
    const s0 = mkState({ eraTurnCounter: 0 });
    expect(applyEraEnd(s0, always).state.currentEraIndex).toBe(1);
    expect(applyEraEnd(s0, never).state).toBe(s0);
  });
});

describe('END_TURN — era progression', () => {
  it('fires EraEnded exactly once, on the turn the era runs out', () => {
    const justBefore = endTurns(mkState(), eraLength(0) - 1);
    expect(eraEndings(justBefore.events)).toHaveLength(0);
    expect(justBefore.state.currentEraIndex).toBe(0);
    expect(justBefore.state.eraTurnCounter).toBe(eraLength(0) - 1);

    const onTheTurn = endTurns(justBefore.state, 1);
    expect(eraEndings(onTheTurn.events)).toEqual([
      { type: 'EraEnded', endedEraIndex: 0, newEraIndex: 1, turn: eraLength(0) + 1 },
    ]);
    expect(onTheTurn.state.currentEraIndex).toBe(1);
    expect(onTheTurn.state.eraTurnCounter).toBe(0);
  });

  it('orders the transition between the ending turn and the next one', () => {
    const { events } = endTurns(mkState({ eraTurnCounter: eraLength(0) - 1 }), 1);
    expect(events.map((e) => e.type)).toEqual(['TurnEnded', 'EraEnded', 'TurnStarted']);
  });

  it('fires exactly once per era across a full playthrough, and never for the final era', () => {
    const nonFinal = Array.from({ length: FINAL_ERA }, (_unused, i) => i);
    const roundsToFinalEra = nonFinal.reduce((sum, i) => sum + eraLength(i), 0);

    const played = endTurns(mkState(), roundsToFinalEra);
    expect(eraEndings(played.events).map((e) => e.endedEraIndex)).toEqual(nonFinal);
    expect(played.state.currentEraIndex).toBe(FINAL_ERA);

    // Play well past the final era's nominal length: it never ends.
    const after = endTurns(played.state, eraLength(FINAL_ERA) + 5);
    expect(eraEndings(after.events)).toHaveLength(0);
    expect(after.state.currentEraIndex).toBe(FINAL_ERA);
    expect(after.state.eraTurnCounter).toBe(eraLength(FINAL_ERA) + 5);
  });

  it('transitions once per round, not once per player (invariant 2)', () => {
    const twoPlayers = mkState({ players: [mkPlayer('p1', 'samo'), mkPlayer('p2', 'rus')] });
    const perRound = 2;

    // p1 has ended the final round of the era, but p2 has not — the round has not wrapped yet.
    const midRound = endTurns(twoPlayers, eraLength(0) * perRound - 1);
    expect(eraEndings(midRound.events)).toHaveLength(0);
    expect(midRound.state.currentEraIndex).toBe(0);

    const wrapped = endTurns(midRound.state, 1);
    expect(eraEndings(wrapped.events)).toHaveLength(1);
    expect(wrapped.state.currentEraIndex).toBe(1);
  });
});
