# Content schemas

One Zod schema per content type. Schemas double as authoring documentation — the shape you see here
is the shape an author must produce. Validation runs at module load (dev) and in
`scripts/validate-content.ts` (CI/prebuild).

- `registry.ts` — the aggregated registry envelope (exists from M0).
- terrain / unit / tech schemas — added in M2–M3.
- civ / sphere schemas + graph-integrity checks — added in M6.
