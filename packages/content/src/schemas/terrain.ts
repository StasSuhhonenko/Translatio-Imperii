import { z } from 'zod';
import { YieldSchema } from './yields';

/** A closed interval within [0, 1]. Used for the generation bands a terrain occupies. */
const Band = z
  .object({
    min: z.number().min(0).max(1),
    max: z.number().min(0).max(1),
  })
  .refine((b) => b.min < b.max, { message: 'band.min must be less than band.max' });

/**
 * A terrain type. `color` is the placeholder-art fill (the real renderer swaps in a spritesheet with
 * zero engine changes — PLAN §6). `elevation`/`moisture` are the generation bands the deterministic
 * map generator classifies tiles into (engine `map/mapgen.ts`): a tile with elevation `e` and moisture
 * `m` takes the first terrain whose `elevation` band contains `e` and whose `moisture` band (if any)
 * contains `m`. Keeping the bands in data is what makes "add a terrain = a data change" hold.
 *
 * `yields` are the base yields a city gets from working the tile (M3); `passable`/`movementCost`
 * drive unit movement and A* pathfinding — impassable terrain (ocean, mountains) is `passable: false`
 * and never entered by land units. All of it is pure data, so tuning stays a content change.
 */
export const TerrainSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.number().int().min(0).max(0xffffff),
  elevation: Band,
  moisture: Band.optional(),
  yields: YieldSchema.default({ food: 0, production: 0, science: 0 }),
  passable: z.boolean().default(true),
  /** Movement points spent to enter this tile. Ignored when `passable` is false. */
  movementCost: z.number().min(1).default(1),
});

export type TerrainDef = z.infer<typeof TerrainSchema>;
