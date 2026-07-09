import { ContentRegistrySchema, type ContentRegistry } from './schemas/registry';
import { terrain } from './terrain';
import { units } from './units';
import { techs } from './techs';
import { spheres } from './spheres';

/**
 * The aggregated, validated content registry — the single entry point the engine and web
 * app read game data through. Validated at module load (fail fast in dev); the deeper
 * graph-integrity checks run in scripts/validate-content.ts (CI/prebuild, wired up in M6).
 */
export const content: ContentRegistry = ContentRegistrySchema.parse({
  terrain,
  units,
  techs,
  spheres,
});

export { ContentRegistrySchema };
export type { ContentRegistry };
export { TerrainSchema } from './schemas/terrain';
export type { TerrainDef } from './schemas/terrain';
export type { CivId, SphereId, TerrainId, TechId, UnitTypeId } from './schemas/ids';
