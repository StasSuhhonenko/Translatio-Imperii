import { z } from 'zod';

/**
 * A unit type (settler, warrior, scout, …) — M3. Purely data: the engine reads `movement`/`sightRange`
 * to drive pathfinding and fog of war, `cost` to price the production queue, and `canFoundCity` to gate
 * `FOUND_CITY`. The scout exists to have a larger `sightRange` than its movement peers — recon is its
 * whole reason to exist (PLAN §3 invariant 8). Adding a unit stays a content change.
 */
export const UnitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Movement points per turn. Terrain `movementCost` is spent from this budget. */
  movement: z.number().int().min(1),
  /** Radius (in hexes) this unit sees for fog of war. */
  sightRange: z.number().int().min(1),
  /** Production points required to build this unit in a city. */
  cost: z.number().int().min(1),
  /** Whether this unit can execute `FOUND_CITY` (settlers). */
  canFoundCity: z.boolean().default(false),
});

export type UnitDef = z.infer<typeof UnitSchema>;
