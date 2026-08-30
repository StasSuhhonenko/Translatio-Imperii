import { contentIndex } from '@historicism/content';
import type { YieldSet } from '@historicism/content';
import type { CityState, GameState } from '../core/state';
import type { HexCoord } from '../core/coords';
import { hexesInRange, axialEquals } from '../map/hex';
import { tileAt } from '../map/access';

/**
 * City yields are computed **at read time** from worked tiles + the owner's civ traits, and are NEVER
 * cached into state (PLAN M3; design §7). This is exactly what makes civ-switching correct: swap the
 * civ and every future yield re-prices automatically, with no stored value to invalidate.
 *
 * Skeleton model: a city works its center tile (free) plus its `population` best-yielding neighbors
 * within `WORK_RADIUS`, then the civ's flat `cityYieldBonus` is added once. Tile overlap between cities
 * is ignored in the skeleton — a simplification, not a rule.
 */
export const WORK_RADIUS = 1;

/**
 * Base science each citizen generates, independent of terrain (M3). Food and production come from worked
 * land; science comes from *people* — so every city always advances research (a Samo city yields no
 * science from grassland or its production trait, and would otherwise sit at 0/turn), and a growing
 * empire researches faster. The one non-terrain base yield in the skeleton; kept as a named constant so
 * it's easy to find and tune.
 */
export const SCIENCE_PER_POP = 1;

const ZERO: YieldSet = { food: 0, production: 0, science: 0 };

function tileYields(state: GameState, hex: HexCoord): YieldSet {
  const tile = tileAt(state.map, hex);
  if (tile === undefined) {
    return ZERO;
  }
  return contentIndex.terrainById.get(tile.terrainId)?.yields ?? ZERO;
}

function addYields(a: YieldSet, b: YieldSet): YieldSet {
  return {
    food: a.food + b.food,
    production: a.production + b.production,
    science: a.science + b.science,
  };
}

function totalYield(y: YieldSet): number {
  return y.food + y.production + y.science;
}

/** The tiles a city works this turn: its center plus its `population` richest in-range neighbors. */
export function workedTiles(state: GameState, city: CityState): HexCoord[] {
  const ranked = hexesInRange(city.position, WORK_RADIUS)
    .filter((hex) => !axialEquals(hex, city.position) && tileAt(state.map, hex) !== undefined)
    .sort((a, b) => totalYield(tileYields(state, b)) - totalYield(tileYields(state, a)))
    .slice(0, city.population);
  return [city.position, ...ranked];
}

/** The civ trait bonus applied once per city (empty when the civ is unknown or trait-less). */
function civBonus(state: GameState, city: CityState): YieldSet {
  const owner = state.players.find((p) => p.id === city.ownerId);
  const civ = owner ? contentIndex.civById.get(owner.civId) : undefined;
  const bonus = civ?.traits.cityYieldBonus ?? {};
  return { food: bonus.food ?? 0, production: bonus.production ?? 0, science: bonus.science ?? 0 };
}

/**
 * A city's yields this turn: summed worked-tile yields plus the owner civ's flat bonus. Pure and
 * recomputed on demand — the read-time contract above.
 */
export function cityYields(state: GameState, city: CityState): YieldSet {
  const fromTiles = workedTiles(state, city).reduce(
    (acc, hex) => addYields(acc, tileYields(state, hex)),
    ZERO,
  );
  const fromPopulation: YieldSet = { food: 0, production: 0, science: city.population * SCIENCE_PER_POP };
  return addYields(addYields(fromTiles, fromPopulation), civBonus(state, city));
}
