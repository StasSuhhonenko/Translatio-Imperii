# era

Eras as real game state (M4): `currentEraIndex`, `eraTurnCounter`. The era-end trigger sits behind an
`EraEndRule` interface — the skeleton rule is a fixed turn count per era (a `content` constant), designed
so a research-threshold trigger can replace it later without touching the transition flow (design doc §9).
Era end emits `EraEnded`.
