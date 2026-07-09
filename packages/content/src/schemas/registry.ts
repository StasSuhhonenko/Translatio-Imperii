import { z } from 'zod';
import { TerrainSchema } from './terrain';

/**
 * The content-registry envelope.
 *
 * Content schemas are authored in their own milestones (M2 terrain, M3 units/techs, M6 spheres/civs).
 * Types not yet authored are validated-but-empty containers, so the load-time validation pipeline
 * exists from M0 and each content type slots into a schema that is already wired up.
 */
export const ContentRegistrySchema = z.object({
  terrain: z.array(TerrainSchema).readonly(),
  units: z.array(z.unknown()).readonly(),
  techs: z.array(z.unknown()).readonly(),
  spheres: z.array(z.unknown()).readonly(),
});

export type ContentRegistry = z.infer<typeof ContentRegistrySchema>;
