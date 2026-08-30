import { describe, it, expect } from 'vitest';
import { applyCommand } from './reducer';
import { mkState, mkPlayer, mkUnit, mkCity, flatMap, indexById } from '../testing/fixtures';
import { offsetToAxial } from '../map/hex';
import { hexSetHas } from './hexset';
import type { GameState } from './state';
import type { CommandRejected } from './events';

const map = flatMap(10, 6, 'grassland');
const origin = offsetToAxial({ col: 1, row: 1 });

function reason(state: GameState, command: Parameters<typeof applyCommand>[1]): string {
  return (applyCommand(state, command).events[0] as CommandRejected).reason;
}

describe('applyCommand — turn rotation', () => {
  it('rotates the active player and advances the round on wrap', () => {
    const s0 = mkState({
      map,
      players: [mkPlayer('p1', 'samo'), mkPlayer('p2', 'rus')],
    });
    expect(s0.activePlayerId).toBe('p1');

    const r1 = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' });
    expect(r1.state.activePlayerId).toBe('p2');
    expect(r1.state.turn).toBe(1);
    expect(r1.events).toContainEqual({ type: 'TurnEnded', playerId: 'p1', turn: 1 });

    const r2 = applyCommand(r1.state, { issuerId: 'p2', type: 'END_TURN' });
    expect(r2.state.activePlayerId).toBe('p1');
    expect(r2.state.turn).toBe(2);
  });
});

describe('applyCommand — authority (invariant 1)', () => {
  const s0 = mkState({
    map,
    players: [mkPlayer('p1', 'samo'), mkPlayer('p2', 'rus')],
    units: indexById([
      mkUnit('u1', 'p1', 'warrior', origin),
      mkUnit('u2', 'p2', 'warrior', offsetToAxial({ col: 5, row: 3 })),
    ]),
  });

  it('rejects a command issued out of turn and leaves state untouched', () => {
    const command = { issuerId: 'p2', type: 'END_TURN' } as const;
    const res = applyCommand(s0, command);
    expect(res.state).toBe(s0);
    expect(res.events).toEqual([{ type: 'CommandRejected', reason: 'NOT_YOUR_TURN', command }]);
  });

  it('rejects moving a unit the issuer does not own', () => {
    expect(
      reason(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'u2', path: [{ q: 6, r: 3 }] }),
    ).toBe('NOT_YOUR_UNIT');
  });

  it('rejects moving a nonexistent unit', () => {
    expect(
      reason(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'ghost', path: [origin] }),
    ).toBe('NO_SUCH_UNIT');
  });
});

describe('applyCommand — MOVE_UNIT', () => {
  const s0 = mkState({ map, units: indexById([mkUnit('u1', 'p1', 'warrior', origin, 2)]) });

  it('moves along the path and reveals fog as it goes', () => {
    const east1 = { q: origin.q + 1, r: origin.r };
    const east2 = { q: origin.q + 2, r: origin.r };
    const res = applyCommand(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'u1', path: [east1, east2] });

    expect(res.state.units.u1!.position).toEqual(east2);
    expect(res.state.units.u1!.movementRemaining).toBe(0);
    expect(res.events).toContainEqual({ type: 'UnitMoved', unitId: 'u1', from: origin, to: east2 });
    // The destination is now explored for p1.
    expect(hexSetHas(res.state.players[0]!.exploredTiles, east2)).toBe(true);
    // Original untouched.
    expect(s0.units.u1!.position).toEqual(origin);
  });

  it('rejects an empty path', () => {
    expect(reason(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'u1', path: [] })).toBe('EMPTY_PATH');
  });

  it('rejects a discontiguous path', () => {
    expect(
      reason(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'u1', path: [{ q: 9, r: 9 }] }),
    ).toBe('INVALID_PATH');
  });
});

describe('applyCommand — FOUND_CITY', () => {
  const withSettler = mkState({ map, units: indexById([mkUnit('u1', 'p1', 'settler', origin)]) });

  it('founds a city, consumes the settler, and draws a name from the civ pool', () => {
    const res = applyCommand(withSettler, { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'u1' });
    const cities = Object.values(res.state.cities);
    expect(cities).toHaveLength(1);
    expect(cities[0]!.name).toBe('Wogastisburg'); // Samo pool[0]
    expect(cities[0]!.position).toEqual(origin);
    expect(res.state.units.u1).toBeUndefined();
    expect(res.state.players[0]!.cityNameCursors.samo).toBe(1);
    expect(res.events[0]!.type).toBe('CityFounded');
  });

  it('rejects a non-settler unit', () => {
    const warriorState = mkState({ map, units: indexById([mkUnit('u1', 'p1', 'warrior', origin)]) });
    expect(reason(warriorState, { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'u1' })).toBe(
      'UNIT_CANNOT_FOUND',
    );
  });

  it('rejects founding on an occupied tile', () => {
    const occupied: GameState = {
      ...withSettler,
      cities: indexById([mkCity('c9', 'p1', origin)]),
    };
    expect(reason(occupied, { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'u1' })).toBe(
      'CANNOT_FOUND_HERE',
    );
  });

  it('rejects founding on impassable terrain', () => {
    const seaState = mkState({
      map: flatMap(6, 6, 'ocean'),
      units: indexById([mkUnit('u1', 'p1', 'settler', origin)]),
    });
    expect(reason(seaState, { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'u1' })).toBe(
      'CANNOT_FOUND_HERE',
    );
  });
});

describe('applyCommand — SET_PRODUCTION', () => {
  const withCity = mkState({ map, cities: indexById([mkCity('c1', 'p1', origin)]) });

  it('sets the city production', () => {
    const res = applyCommand(withCity, {
      issuerId: 'p1',
      type: 'SET_PRODUCTION',
      cityId: 'c1',
      item: { kind: 'unit', unitTypeId: 'warrior' },
    });
    expect(res.state.cities.c1!.production).toEqual({ kind: 'unit', unitTypeId: 'warrior' });
  });

  it('rejects an unknown unit type and a missing city', () => {
    expect(
      reason(withCity, {
        issuerId: 'p1',
        type: 'SET_PRODUCTION',
        cityId: 'c1',
        item: { kind: 'unit', unitTypeId: 'dragon' },
      }),
    ).toBe('UNKNOWN_UNIT_TYPE');
    expect(
      reason(withCity, {
        issuerId: 'p1',
        type: 'SET_PRODUCTION',
        cityId: 'nope',
        item: { kind: 'unit', unitTypeId: 'warrior' },
      }),
    ).toBe('NO_SUCH_CITY');
  });
});

describe('applyCommand — SET_RESEARCH', () => {
  const s0 = mkState({ map });

  it('sets an available tech as current', () => {
    const res = applyCommand(s0, { issuerId: 'p1', type: 'SET_RESEARCH', techId: 'pottery' });
    expect(res.state.players[0]!.research.currentTechId).toBe('pottery');
  });

  it('rejects a tech whose prerequisites are unmet', () => {
    expect(reason(s0, { issuerId: 'p1', type: 'SET_RESEARCH', techId: 'writing' })).toBe(
      'TECH_UNAVAILABLE',
    );
  });
});

describe('applyCommand — END_TURN economy tick', () => {
  it('grows a city, completes production, and refreshes movement', () => {
    const city = mkCity('c1', 'p1', origin, {
      population: 1,
      foodStored: 9,
      production: { kind: 'unit', unitTypeId: 'warrior' },
      productionStored: 9,
    });
    const s0 = mkState({ map, cities: indexById([city]), nextEntityId: 1 });

    const res = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' });
    expect(res.state.cities.c1!.population).toBe(2); // grew
    const produced = Object.values(res.state.units);
    expect(produced).toHaveLength(1);
    expect(produced[0]!.typeId).toBe('warrior');
    expect(produced[0]!.movementRemaining).toBe(2); // reset for its owner's new turn
    expect(res.state.turn).toBe(2);
    expect(res.events.map((e) => e.type)).toContain('CityGrew');
    expect(res.events.map((e) => e.type)).toContain('UnitProduced');
  });

  it('completes research funded by city science — even for a science-trait-less civ (Samo)', () => {
    const city = mkCity('c1', 'p1', origin, { population: 1 });
    const s0 = mkState({
      map,
      players: [
        { ...mkPlayer('p1', 'samo'), research: { currentTechId: 'pottery', progress: 19, completed: [] } },
      ],
      cities: indexById([city]),
    });
    // Every city yields base science from population (pop-1 ⇒ +1/turn); 19 + 1 = 20 = pottery cost.
    // This is the regression guard for "research is stale each turn" on the default Samo game.
    const res = applyCommand(s0, { issuerId: 'p1', type: 'END_TURN' });
    expect(res.state.players[0]!.research.completed).toContain('pottery');
    expect(res.events).toContainEqual({ type: 'TechResearched', playerId: 'p1', techId: 'pottery' });
  });
});
