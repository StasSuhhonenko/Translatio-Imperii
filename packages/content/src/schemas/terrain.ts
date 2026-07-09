import { z } from 'zod';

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
 */
export const TerrainSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.number().int().min(0).max(0xffffff),
  elevation: Band,
  moisture: Band.optional(),
});

export type TerrainDef = z.infer<typeof TerrainSchema>;
