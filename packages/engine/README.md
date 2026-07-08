# @historicism/engine

The **pure, deterministic** game engine. It never depends on React, the DOM, Next.js, or anything in
`apps/` — only `immer` and `@historicism/content` (PLAN §2, "the one architectural law"). It is a
**sealed clock**: no `Math.random`, no `Date`, no I/O — all randomness flows through a seeded RNG whose
state lives in `GameState` (PLAN §3). These rules are lint-enforced (`eslint.config.mjs`).

**Determinism contract:** same seed + same command sequence ⇒ identical final state.

## Modules

| Module        | Responsibility                                                          | Milestone |
| ------------- | ----------------------------------------------------------------------- | --------- |
| `core/`       | `GameState`, `Command` union, `applyCommand` reducer, `GameEvent` union | M1        |
| `rng/`        | Seeded deterministic RNG (state serialized in `GameState`)              | M1        |
| `log/`        | `CommandLog`, `replay(seed, log)`, `hashState(state)`                   | M1        |
| `map/`        | Hex grid math (axial coords), map generation, pathfinding               | M2–M3     |
| `units/`      | Unit runtime logic, movement, combat stub                               | M3        |
| `visibility/` | Per-player fog of war (explored + visible-now)                          | M3        |
| `cities/`     | Founding, growth, read-time yields, production queue                    | M3        |
| `tech/`       | Research and tech-tree progression                                      | M3        |
| `era/`        | Era as real state, era-end trigger behind an `EraEndRule` interface     | M4        |
| `succession/` | Candidate resolution + civ transition (no recommendation engine)        | M5        |
| `save/`       | Serialization, `saveVersion`, migrations                                | M1 / M7   |
| `ai/`         | `AIController` interface + minimal heuristic implementation             | M7        |

The M0 scaffold ships these as empty modules with README stubs; each is filled in its milestone.
