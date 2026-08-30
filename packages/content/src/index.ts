import { ContentRegistrySchema, type ContentRegistry } from './schemas/registry';
import { buildIndex, type ContentIndex } from './lookup';
import { terrain } from './terrain';
import { units } from './units';
import { techs } from './techs';
import { spheres } from './spheres';
import { eras } from './eras';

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
  eras,
});

/** O(1) id → def lookups over the validated registry (see lookup.ts). */
export const contentIndex: ContentIndex = buildIndex(content);

export { ContentRegistrySchema };
export type { ContentRegistry };
export type { ContentIndex };
export { TerrainSchema, YieldSchema, YieldDeltaSchema } from './schemas';
export { UnitSchema, TechSchema, CivSchema, TraitSetSchema, SphereSchema, EraSchema } from './schemas';
export type { TerrainDef, YieldSet, YieldDelta } from './schemas';
export type { UnitDef, TechDef, CivDef, TraitSet, SphereDef, EraDef } from './schemas';
export type { CivId, SphereId, TerrainId, TechId, UnitTypeId, EraId } from './schemas/ids';
