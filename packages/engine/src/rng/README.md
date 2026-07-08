# rng

Seeded deterministic RNG (M1). The RNG **state lives inside `GameState`** — advancing the RNG is a
state transition, which is what makes `same seed + same commands ⇒ identical state` hold. No
`Math.random` anywhere in the engine (lint-enforced).
