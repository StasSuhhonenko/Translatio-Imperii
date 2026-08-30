import type { UnitDef } from './schemas/unit';

/**
 * The skeleton unit set (M3). Three roles that make the sandbox loop work:
 *   settler — founds cities (`canFoundCity`), the seed of expansion;
 *   warrior — the cheap generic unit the production queue builds;
 *   scout   — deliberately the widest `sightRange`, so recon is its reason to exist (PLAN §3 inv. 8).
 * Adding a unit is a content change; the engine reads these fields generically.
 */
export const units: readonly UnitDef[] = [
  { id: 'settler', name: 'Settler', movement: 2, sightRange: 2, cost: 15, canFoundCity: true },
  { id: 'warrior', name: 'Warrior', movement: 2, sightRange: 2, cost: 10, canFoundCity: false },
  { id: 'scout', name: 'Scout', movement: 3, sightRange: 3, cost: 8, canFoundCity: false },
];
