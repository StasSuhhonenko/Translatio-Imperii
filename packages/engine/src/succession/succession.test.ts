import { describe, it, expect } from 'vitest';
import { applyCommand } from '../core/reducer';
import { createGame } from '../core/newGame';
import { serialize, deserialize } from '../save/save';
import { mkState, mkPlayer, mkCity, mkUnit, flatMap, indexById } from '../testing/fixtures';
import { offsetToAxial } from '../map/hex';
import { eraAt } from '../era/eras';
import { cityYields } from '../cities/yields';
import { SuccessionResolver, defaultSuccessionResolver } from './resolver';
import { applyCivSwitch, openSuccessionChoices } from './transition';
import type { GameState } from '../core/state';
import type { GameEvent, CommandRejected } from '../core/events';

/**
 * M5 acceptance (PLAN §7): a Slavic start reaches era 2, the choice offers Bohemia and Kievan Rus,
 * either is choosable, `civPath` records the lineage, post-switch yields reflect the new civ's traits,
 * new cities draw from the new pool while old cities keep their names, and save/load mid-choice works.
 */

const map = flatMap(10, 6, 'grassland');
const origin = offsetToAxial({ col: 1, row: 1 });
const eraLength = (index: number): number => eraAt(index)!.lengthInTurns;

function reason(state: GameState, command: Parameters<typeof applyCommand>[1]): string {
  return (applyCommand(state, command).events[0] as CommandRejected).reason;
}

/**
 * Play `rounds` rounds of a single-player game, resolving each succession with `pick` — the scripted
 * playthrough the acceptance criteria describe. Returns the state plus every event produced.
 */
function play(
  start: GameState,
  rounds: number,
  pick: (candidates: readonly string[]) => string = (c) => c[0]!,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  let state = start;
  Array.from({ length: rounds }).forEach(() => {
    const pending = state.players.find((p) => p.id === state.activePlayerId)!.pendingChoice;
    if (pending !== null) {
      const chosen = applyCommand(state, {
        issuerId: state.activePlayerId,
        type: 'CHOOSE_SUCCESSOR',
        civId: pick(pending.candidates.map((c) => c.civId)),
      });
      state = chosen.state;
      events.push(...chosen.events);
    }
    const ended = applyCommand(state, { issuerId: state.activePlayerId, type: 'END_TURN' });
    state = ended.state;
    events.push(...ended.events);
  });
  return { state, events };
}

/** Rounds needed to arrive in era 2 (both earlier eras played out in full). */
const ROUNDS_TO_ERA_2 = eraLength(0) + eraLength(1);

describe('SuccessionResolver', () => {
  it('offers the era-1 successor of Samo', () => {
    const state = mkState({ currentEraIndex: 1 });
    expect(defaultSuccessionResolver.getCandidates(state, 'p1')).toEqual([{ civId: 'moravia' }]);
  });

  it('offers both era-2 branches of Great Moravia, in sphere-file data order', () => {
    const state = mkState({ currentEraIndex: 2, players: [mkPlayer('p1', 'moravia')] });
    // Unranked and unscored (PLAN §5): data order is the whole ordering contract.
    expect(defaultSuccessionResolver.getCandidates(state, 'p1')).toEqual([
      { civId: 'bohemia' },
      { civId: 'rus' },
    ]);
  });

  it('offers nothing at a dead end, rather than throwing', () => {
    // Bohemia has no authored successor yet (era 3+ is M6 content), and era 2 is the final era anyway.
    const state = mkState({ currentEraIndex: 3, players: [mkPlayer('p1', 'bohemia')] });
    expect(defaultSuccessionResolver.getCandidates(state, 'p1')).toEqual([]);
    expect(defaultSuccessionResolver.getCandidates(state, 'nobody')).toEqual([]);
  });

  it('appends injectedCandidates — the reserved cross-sphere seam (design §10)', () => {
    const state = mkState({
      currentEraIndex: 2,
      players: [mkPlayer('p1', 'moravia')],
      injectedCandidates: { p1: ['samo'] },
    });
    expect(new SuccessionResolver().getCandidates(state, 'p1')).toEqual([
      { civId: 'bohemia' },
      { civId: 'rus' },
      { civId: 'samo' },
    ]);
  });

  it('ignores injected ids that name no civ, and never duplicates a graph successor', () => {
    const state = mkState({
      currentEraIndex: 2,
      players: [mkPlayer('p1', 'moravia')],
      injectedCandidates: { p1: ['bohemia', 'atlantis'] },
    });
    expect(defaultSuccessionResolver.getCandidates(state, 'p1')).toEqual([
      { civId: 'bohemia' },
      { civId: 'rus' },
    ]);
  });

  it('never populates the recommendation seam (PLAN §5 scope guard)', () => {
    const state = mkState({ currentEraIndex: 2, players: [mkPlayer('p1', 'moravia')] });
    const candidates = defaultSuccessionResolver.getCandidates(state, 'p1');
    expect(candidates.every((c) => c.recommendation === undefined)).toBe(true);
  });
});

describe('openSuccessionChoices', () => {
  it('opens a choice for each player who has candidates, and leaves the others alone', () => {
    const state = mkState({
      currentEraIndex: 1,
      players: [mkPlayer('p1', 'samo'), mkPlayer('p2', 'bohemia')],
    });
    const opened = openSuccessionChoices(state);
    expect(opened.players[0]!.pendingChoice).toEqual({
      type: 'successor',
      candidates: [{ civId: 'moravia' }],
    });
    expect(opened.players[1]!.pendingChoice).toBeNull(); // Bohemia has no era-1 successor
  });
});

describe('applyCivSwitch', () => {
  it('closes the outgoing tenure, opens the successor’s, and reports the switch', () => {
    const state = mkState({ turn: 16, currentEraIndex: 1 });
    const { state: next, events } = applyCivSwitch(state, 'p1', 'moravia');
    const player = next.players[0]!;

    expect(player.civId).toBe('moravia');
    expect(player.civPath).toEqual([
      { civId: 'samo', fromTurn: 1, toTurn: 16 },
      { civId: 'moravia', fromTurn: 16, toTurn: null },
    ]);
    expect(events).toEqual([
      {
        type: 'CivSwitched',
        playerId: 'p1',
        fromCivId: 'samo',
        toCivId: 'moravia',
        eraIndex: 1,
        turn: 16,
      },
    ]);
    expect(state.players[0]!.civId).toBe('samo'); // original untouched
  });
});

describe('CHOOSE_SUCCESSOR command', () => {
  const pending = mkState({
    map,
    currentEraIndex: 2,
    players: [
      mkPlayer('p1', 'moravia', {
        pendingChoice: { type: 'successor', candidates: [{ civId: 'bohemia' }, { civId: 'rus' }] },
      }),
    ],
  });

  it('accepts either candidate — eligibility is never gated (design §5.1)', () => {
    ['bohemia', 'rus'].forEach((civId) => {
      const res = applyCommand(pending, { issuerId: 'p1', type: 'CHOOSE_SUCCESSOR', civId });
      expect(res.state.players[0]!.civId).toBe(civId);
      expect(res.state.players[0]!.pendingChoice).toBeNull();
    });
  });

  it('rejects a civ that was not offered, and a choice with nothing pending', () => {
    expect(reason(pending, { issuerId: 'p1', type: 'CHOOSE_SUCCESSOR', civId: 'samo' })).toBe(
      'NOT_A_CANDIDATE',
    );
    expect(
      reason(mkState({ map }), { issuerId: 'p1', type: 'CHOOSE_SUCCESSOR', civId: 'moravia' }),
    ).toBe('NO_PENDING_CHOICE');
  });

  it('rejects a command from a player who does not exist', () => {
    expect(reason(pending, { issuerId: 'ghost', type: 'END_TURN' })).toBe('UNKNOWN_PLAYER');
  });

  it('is NOT turn-bound — a player resolves their own choice out of turn (invariant 4)', () => {
    const twoPlayers = mkState({
      map,
      currentEraIndex: 2,
      players: [
        mkPlayer('p1', 'samo'),
        mkPlayer('p2', 'moravia', {
          pendingChoice: { type: 'successor', candidates: [{ civId: 'rus' }] },
        }),
      ],
    });
    expect(twoPlayers.activePlayerId).toBe('p1');

    const res = applyCommand(twoPlayers, { issuerId: 'p2', type: 'CHOOSE_SUCCESSOR', civId: 'rus' });
    expect(res.state.players[1]!.civId).toBe('rus');
    expect(res.events.some((e) => e.type === 'CommandRejected')).toBe(false);
  });
});

describe('END_TURN while a choice is pending', () => {
  const blocked = (): GameState =>
    mkState({
      map,
      currentEraIndex: 1,
      players: [
        mkPlayer('p1', 'samo', {
          pendingChoice: { type: 'successor', candidates: [{ civId: 'moravia' }] },
        }),
      ],
    });

  it('is rejected and leaves state untouched (design §6 step 2)', () => {
    const state = blocked();
    const command = { issuerId: 'p1', type: 'END_TURN' } as const;
    const res = applyCommand(state, command);
    expect(res.state).toBe(state);
    expect(res.events).toEqual([{ type: 'CommandRejected', reason: 'PENDING_CHOICE', command }]);
  });

  it('is allowed again once the choice is made', () => {
    const chosen = applyCommand(blocked(), {
      issuerId: 'p1',
      type: 'CHOOSE_SUCCESSOR',
      civId: 'moravia',
    }).state;
    expect(applyCommand(chosen, { issuerId: 'p1', type: 'END_TURN' }).state.turn).toBe(2);
  });

  it('survives save/load mid-choice', () => {
    const game = createGame({
      seed: 'mid-choice',
      players: [{ id: 'p1', civId: 'samo' }],
      map: { width: 12, height: 10 },
    });
    const mid = play(game, eraLength(0)).state;
    expect(mid.players[0]!.pendingChoice).not.toBeNull();

    const loaded = deserialize(serialize(mid));
    expect(loaded.players[0]!.pendingChoice).toEqual(mid.players[0]!.pendingChoice);
    expect(serialize(loaded)).toBe(serialize(mid));

    // And the choice is still resolvable after the round trip.
    const resumed = applyCommand(loaded, {
      issuerId: 'p1',
      type: 'CHOOSE_SUCCESSOR',
      civId: 'moravia',
    });
    expect(resumed.state.players[0]!.civId).toBe('moravia');
  });
});

describe('scripted playthrough to era 2 (M5 acceptance)', () => {
  const start = (): GameState =>
    mkState({
      map,
      cities: indexById([mkCity('c1', 'p1', origin, { name: 'Wogastisburg' })]),
      units: indexById([mkUnit('u1', 'p1', 'settler', offsetToAxial({ col: 4, row: 3 }))]),
      players: [mkPlayer('p1', 'samo', { cityNameCursors: { samo: 1 } })],
      // The counter must sit past every id already minted, as it does in a real game — otherwise a
      // later founding re-mints `c1` and overwrites the capital this test is about.
      nextEntityId: 2,
    });

  it('offers Bohemia and Kievan Rus at era 2, and either is choosable', () => {
    const atEra2 = play(start(), ROUNDS_TO_ERA_2).state;
    expect(atEra2.currentEraIndex).toBe(2);
    expect(atEra2.players[0]!.civId).toBe('moravia');
    expect(atEra2.players[0]!.pendingChoice).toEqual({
      type: 'successor',
      candidates: [{ civId: 'bohemia' }, { civId: 'rus' }],
    });

    ['bohemia', 'rus'].forEach((civId) => {
      const res = applyCommand(atEra2, { issuerId: 'p1', type: 'CHOOSE_SUCCESSOR', civId });
      expect(res.state.players[0]!.civId).toBe(civId);
    });
  });

  it('records the whole lineage in civPath', () => {
    const { state } = play(start(), ROUNDS_TO_ERA_2 + 1, (candidates) =>
      candidates.includes('rus') ? 'rus' : candidates[0]!,
    );
    const path = state.players[0]!.civPath;
    expect(path.map((entry) => entry.civId)).toEqual(['samo', 'moravia', 'rus']);
    // Every tenure but the current one is closed, and they chain without gaps.
    expect(path[path.length - 1]!.toTurn).toBeNull();
    expect(path[0]!.toTurn).toBe(path[1]!.fromTurn);
    expect(path[1]!.toTurn).toBe(path[2]!.fromTurn);
  });

  it('re-prices city yields from the new civ traits, with nothing cached', () => {
    const atEra2 = play(start(), ROUNDS_TO_ERA_2).state;
    const asMoravia = cityYields(atEra2, atEra2.cities.c1!); // +1 food trait

    const switchTo = (civId: string): GameState =>
      applyCommand(atEra2, { issuerId: 'p1', type: 'CHOOSE_SUCCESSOR', civId }).state;

    const asBohemia = switchTo('bohemia'); // +1 science trait
    const asRus = switchTo('rus'); // +1 production trait
    const bohemiaYields = cityYields(asBohemia, asBohemia.cities.c1!);
    const rusYields = cityYields(asRus, asRus.cities.c1!);

    expect(bohemiaYields.science).toBe(asMoravia.science + 1);
    expect(bohemiaYields.food).toBe(asMoravia.food - 1);
    expect(rusYields.production).toBe(asMoravia.production + 1);
    expect(rusYields.food).toBe(asMoravia.food - 1);
  });

  it('keeps old city names and draws new ones from the successor pool (design §8)', () => {
    const atEra2 = play(start(), ROUNDS_TO_ERA_2).state;
    const asRus = applyCommand(atEra2, {
      issuerId: 'p1',
      type: 'CHOOSE_SUCCESSOR',
      civId: 'rus',
    }).state;

    const founded = applyCommand(asRus, { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'u1' }).state;
    expect(founded.cities.c1!.name).toBe('Wogastisburg'); // the Samo-era capital keeps its name
    expect(Object.values(founded.cities).map((c) => c.name)).toContain('Kyiv'); // Rus pool[0]

    // Pools are consumed per civ, non-destructively: Samo's cursor is untouched by the Rus founding.
    expect(founded.players[0]!.cityNameCursors.samo).toBe(1);
    expect(founded.players[0]!.cityNameCursors.rus).toBe(1);
  });
});
