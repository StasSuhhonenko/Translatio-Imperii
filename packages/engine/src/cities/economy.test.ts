import { describe, it, expect } from 'vitest';
import { tickCity, foodToGrow, playerScienceIncome } from './economy';
import { mkState, mkPlayer, mkCity, flatMap, indexById } from '../testing/fixtures';
import { offsetToAxial } from '../map/hex';

const map = flatMap(5, 5, 'grassland');
const center = offsetToAxial({ col: 2, row: 2 });

describe('foodToGrow', () => {
  it('scales with population', () => {
    expect(foodToGrow(1)).toBe(10);
    expect(foodToGrow(2)).toBe(15);
  });
});

describe('tickCity — growth', () => {
  it('banks food and grows when the threshold is met', () => {
    const city = mkCity('c1', 'p1', center, { population: 1, foodStored: 9 });
    const state = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });

    // pop-1 city works 2 grassland tiles → +4 food; 9 + 4 = 13 ≥ 10 ⇒ grows, carrying 3.
    const tick = tickCity(state, city);
    expect(tick.grew).toBe(true);
    expect(tick.city.population).toBe(2);
    expect(tick.city.foodStored).toBe(3);
  });

  it('does not grow before the threshold', () => {
    const city = mkCity('c1', 'p1', center, { population: 1, foodStored: 0 });
    const state = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });
    const tick = tickCity(state, city);
    expect(tick.grew).toBe(false);
    expect(tick.city.foodStored).toBe(4);
  });
});

describe('tickCity — production', () => {
  it('banks production and completes the queued unit', () => {
    const city = mkCity('c1', 'p1', center, {
      production: { kind: 'unit', unitTypeId: 'warrior' }, // cost 10
      productionStored: 9,
    });
    const state = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });

    // Samo's +1 production trait ⇒ +1/turn; 9 + 1 = 10 ≥ 10 ⇒ warrior produced, queue clears.
    const tick = tickCity(state, city);
    expect(tick.producedUnitTypeId).toBe('warrior');
    expect(tick.city.production).toBeNull();
    expect(tick.city.productionStored).toBe(0);
  });

  it('does not complete before the cost is met', () => {
    const city = mkCity('c1', 'p1', center, {
      production: { kind: 'unit', unitTypeId: 'warrior' },
      productionStored: 0,
    });
    const state = mkState({ map, players: [mkPlayer('p1', 'samo')], cities: indexById([city]) });
    const tick = tickCity(state, city);
    expect(tick.producedUnitTypeId).toBeNull();
    expect(tick.city.productionStored).toBe(1);
  });
});

describe('playerScienceIncome', () => {
  it('sums science across the player owned cities (base + trait)', () => {
    const a = mkCity('c1', 'p1', center, { population: 1 });
    const b = mkCity('c2', 'p1', offsetToAxial({ col: 0, row: 0 }), { population: 1 });
    const state = mkState({
      map,
      players: [mkPlayer('p1', 'bohemia')], // +1 science trait, atop +1 base per pop
      cities: indexById([a, b]),
    });
    // each pop-1 city: base 1 + trait 1 = 2 science; two cities ⇒ 4.
    expect(playerScienceIncome(state, 'p1')).toBe(4);
  });
});
