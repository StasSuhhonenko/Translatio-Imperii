import { contentIndex } from '@historicism/content';
import type { UnitTypeId } from '@historicism/content';
import type { CityState, GameState } from '../core/state';
import type { PlayerId } from '../core/ids';
import { cityYields } from './yields';

/**
 * The per-turn city economy tick (M3): food grows population, production builds the queued unit. Yields
 * are read fresh via `cityYields` (never cached), so this stays correct across a civ switch. `tickCity`
 * is pure and returns *intent* — the new city fields plus whether it grew and what unit (if any) it
 * finished — leaving entity creation (with a deterministic id) to the reducer, which owns state shape.
 */
export const GROWTH_BASE = 10;
export const GROWTH_PER_POP = 5;

/** Food needed to grow from `population` to the next size. */
export function foodToGrow(population: number): number {
  return GROWTH_BASE + GROWTH_PER_POP * (population - 1);
}

export interface CityTick {
  readonly city: CityState;
  readonly grew: boolean;
  readonly producedUnitTypeId: UnitTypeId | null;
}

export function tickCity(state: GameState, city: CityState): CityTick {
  const yields = cityYields(state, city);

  const grownFood = city.foodStored + yields.food;
  const threshold = foodToGrow(city.population);
  const grew = grownFood >= threshold;
  const population = grew ? city.population + 1 : city.population;
  const foodStored = grew ? grownFood - threshold : grownFood;

  const bankedProduction = city.productionStored + yields.production;
  const cost =
    city.production !== null
      ? (contentIndex.unitById.get(city.production.unitTypeId)?.cost ?? Infinity)
      : Infinity;
  const finished = city.production !== null && bankedProduction >= cost;
  const producedUnitTypeId = finished ? city.production!.unitTypeId : null;

  return {
    city: {
      ...city,
      population,
      foodStored,
      production: finished ? null : city.production,
      productionStored: finished ? bankedProduction - cost : bankedProduction,
    },
    grew,
    producedUnitTypeId,
  };
}

/** Total science a player's cities produce this turn (read-time, summed across owned cities). */
export function playerScienceIncome(state: GameState, playerId: PlayerId): number {
  return Object.values(state.cities)
    .filter((city) => city.ownerId === playerId)
    .reduce((sum, city) => sum + cityYields(state, city).science, 0);
}
