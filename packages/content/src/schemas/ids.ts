/**
 * Content-facing identifier types — references *into* the content registry.
 *
 * Plain string aliases for now; a future hardening pass may brand them (e.g. via Zod `.brand()`)
 * without changing call sites' runtime behaviour. Kept in one place so the engine and web share a
 * single source of truth. Instance ids created *during play* (PlayerId, UnitId, CityId) are an
 * engine concern and live in `@historicism/engine`, not here.
 */
export type CivId = string;
export type SphereId = string;
export type TerrainId = string;
export type TechId = string;
export type UnitTypeId = string;
export type EraId = string;
