import { z } from 'zod';

/**
 * The content-registry envelope.
 *
 * Individual content schemas (terrain, units, techs, civs, spheres) are authored in
 * their own milestones (M2 terrain, M3 units/techs, M6 spheres/civs). Until then the
 * registry is a validated-but-empty container, so the load-time validation pipeline
 * exists from M0 and each content type slots into a schema that is already wired up.
 */
export const ContentRegistrySchema = z.object({
  terrain: z.array(z.unknown()).readonly(),
  units: z.array(z.unknown()).readonly(),
  techs: z.array(z.unknown()).readonly(),
  spheres: z.array(z.unknown()).readonly(),
});

export type ContentRegistry = z.infer<typeof ContentRegistrySchema>;
