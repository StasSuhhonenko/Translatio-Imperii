import { z } from 'zod';
import { TerrainSchema } from './terrain';
import { UnitSchema } from './unit';
import { TechSchema } from './tech';
import { SphereSchema } from './civ';
import { EraSchema } from './era';

/**
 * The content-registry envelope.
 *
 * Content schemas are authored in their own milestones (M2 terrain, M3 units/techs/spheres, M4 eras,
 * M6 full sphere buildout). Each content type slots into a schema wired up here, so the load-time
 * validation pipeline has existed since M0. Deeper graph-integrity checks (succession DAG, tech
 * prerequisites, every `CivDef.eraIndex` addressing a real era) run in scripts/validate-content.ts
 * (CI/prebuild, wired up in M6).
 *
 * `eras` is `.min(1)` because `currentEraIndex` indexes into it — a game must always be in some era.
 */
export const ContentRegistrySchema = z.object({
  terrain: z.array(TerrainSchema).readonly(),
  units: z.array(UnitSchema).readonly(),
  techs: z.array(TechSchema).readonly(),
  spheres: z.array(SphereSchema).readonly(),
  eras: z.array(EraSchema).min(1).readonly(),
});

export type ContentRegistry = z.infer<typeof ContentRegistrySchema>;
