# @historicism/content

**Data-only** package: the typed, Zod-validated definitions the engine and web app consume.
It imports **nothing but `zod`** (PLAN §2). No game logic lives here — only data and the schemas
that validate it.

```
src/schemas/    Zod schemas for every content type (schemas double as authoring docs)
src/terrain.ts  Terrain types            (populated M2)
src/units.ts    Unit definitions         (populated M3)
src/techs.ts    Tech tree                (populated M3)
src/spheres/    One file per cultural sphere: slavic.ts, germanic.ts, … (populated M6)
src/index.ts    Aggregated, validated content registry
```

**Adding a civ or sphere is a data change, not a code change** (PLAN §3 goal). If adding content
ever requires touching engine code, that is an architecture bug. Graph-integrity is enforced by
[scripts/validate-content.ts](../../scripts/validate-content.ts) in CI/prebuild (fleshed out in M6).
