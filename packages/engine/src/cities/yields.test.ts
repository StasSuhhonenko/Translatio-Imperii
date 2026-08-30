import { describe, it, expect } from 'vitest';
import { cityYields, workedTiles } from './yields';
import { mkState, mkPlayer, mkCity, flatMap, indexById } from '../testing/fixtures';
import { offsetToAxial } from '../map/hex';
import type { MapState, TileState } from '../core/state';

describe('cityYields — worked tiles', () => {
  it('works the center plus population-many neighbors', () => {
    const map = flatMap(5, 5, 'grassland');
    const center = offsetToAxial({ col: 2, row: 2 });
    const city = mkCity('c1', 'p1', center, { population: 2 });
    const state = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });

    expect(workedTiles(state, city)).toHaveLength(3); // center + 2 by population
    // 3 grassland tiles × food 2 = 6 food; Samo's trait adds +1 production; pop-2 ⇒ +2 base science.
    expect(cityYields(state, city)).toEqual({ food: 6, production: 1, science: 2 });
  });

  it('prefers higher-yield neighbors (hills over ocean)', () => {
    // Single-row map so each tile has exactly its west/east neighbors.
    const tiles: TileState[] = [
      { position: offsetToAxial({ col: 0, row: 0 }), terrainId: 'hills' }, // total yield 2
      { position: offsetToAxial({ col: 1, row: 0 }), terrainId: 'grassland' }, // center
      { position: offsetToAxial({ col: 2, row: 0 }), terrainId: 'ocean' }, // total yield 1
    ];
    const map: MapState = { width: 3, height: 1, tiles };
    const center = offsetToAxial({ col: 1, row: 0 });
    const city = mkCity('c1', 'p1', center, { population: 1 });
    const state = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });

    const worked = workedTiles(state, city);
    expect(worked).toContainEqual(offsetToAxial({ col: 0, row: 0 })); // hills chosen
    expect(worked).not.toContainEqual(offsetToAxial({ col: 2, row: 0 })); // ocean skipped
  });
});

describe('cityYields — trait application (read-time)', () => {
  const map = flatMap(5, 5, 'grassland');
  const center = offsetToAxial({ col: 2, row: 2 });
  const city = mkCity('c1', 'p1', center, { population: 1 });

  it("adds the owner civ's flat trait bonus (over a pop-1 base of +1 science)", () => {
    const samo = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });
    const bohemia = mkState({ map, players: [mkPlayer('p1', 'bohemia')], cities: indexById([city]) });

    expect(cityYields(samo, city).production).toBe(1); // Samo: +1 production
    expect(cityYields(samo, city).science).toBe(1); // base only (pop 1)
    expect(cityYields(bohemia, city).production).toBe(0);
    expect(cityYields(bohemia, city).science).toBe(2); // base 1 + Bohemia's +1 science trait
  });

  it('re-prices when the civ changes — no cached yields (the civ-switch guarantee)', () => {
    const before = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });
    const after = { ...before, players: [{ ...before.players[0]!, civId: 'bohemia' }] };

    expect(cityYields(before, city).production).toBe(1); // Samo trait
    expect(cityYields(after, city).production).toBe(0); // Bohemia has no production trait
    expect(cityYields(after, city).science).toBe(2); // base 1 + Bohemia's +1
  });

  it('applies only the base for an unknown civ (graceful, trait-less)', () => {
    const unknown = mkState({ map, players: [mkPlayer('p1', 'nonexistent')], cities: indexById([city]) });
    expect(cityYields(unknown, city)).toEqual({ food: 4, production: 0, science: 1 });
  });
});
