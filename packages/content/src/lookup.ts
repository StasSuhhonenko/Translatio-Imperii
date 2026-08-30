import type { ContentRegistry } from './schemas/registry';
import type { TerrainDef } from './schemas/terrain';
import type { UnitDef } from './schemas/unit';
import type { TechDef } from './schemas/tech';
import type { CivDef } from './schemas/civ';
import type { CivId, SphereId, TechId, TerrainId, UnitTypeId } from './schemas/ids';

/**
 * O(1) lookups over the validated registry, built once at load. The engine and web resolve content by
 * id constantly (a unit's stats, a tile's yields, a civ's traits) — indexing here keeps those hot paths
 * off `Array.find` and gives content a single, typed home for "def by id".
 *
 * `civs` is flattened from `spheres[].civs`; the sphere DAG guarantees ids are globally unique, so a
 * flat civ index is safe. Lookups return `undefined` for unknown ids — callers decide whether that is a
 * hard error (e.g. a missing unit type) or a soft one (e.g. a test civ with no authored traits).
 */
export interface ContentIndex {
  readonly terrainById: ReadonlyMap<TerrainId, TerrainDef>;
  readonly unitById: ReadonlyMap<UnitTypeId, UnitDef>;
  readonly techById: ReadonlyMap<TechId, TechDef>;
  readonly civById: ReadonlyMap<CivId, CivDef>;
  readonly civsBySphere: ReadonlyMap<SphereId, readonly CivDef[]>;
}

function indexBy<T, K>(items: readonly T[], key: (item: T) => K): Map<K, T> {
  return new Map(items.map((item) => [key(item), item]));
}

export function buildIndex(registry: ContentRegistry): ContentIndex {
  const civs = registry.spheres.flatMap((sphere) => sphere.civs);
  return {
    terrainById: indexBy(registry.terrain, (t) => t.id),
    unitById: indexBy(registry.units, (u) => u.id),
    techById: indexBy(registry.techs, (t) => t.id),
    civById: indexBy(civs, (c) => c.id),
    civsBySphere: new Map(registry.spheres.map((s) => [s.id, s.civs])),
  };
}
