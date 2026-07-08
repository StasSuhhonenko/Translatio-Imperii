# Cultural spheres

One file per cultural sphere (`slavic.ts`, `germanic.ts`, …), each exporting that sphere's civs as a
succession DAG (`predecessors[]` edges). Aggregated by `index.ts`.

A sphere is a hard succession constraint: players never leave their sphere (civ-switching design §2).
The reference Slavic sphere (eras 0–7, including the speculative branch) and one additional sphere are
authored in M6; see [docs/design/civ-switching.md](../../../../docs/design/civ-switching.md) §3.
