/**
 * Runtime instance identifiers — created during play (players joined, units built, cities founded).
 * Distinct from the content-facing ids (`CivId`, `TechId`, …) in `@historicism/content`, which are
 * references into authored data. Plain string aliases for now (see the note in content's `ids.ts`).
 */
export type PlayerId = string;
export type UnitId = string;
export type CityId = string;
