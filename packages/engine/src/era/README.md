# era

Eras as real game state (M4): `currentEraIndex` is a position in the authored `content.eras` table and
`eraTurnCounter` counts rounds elapsed in the era so far.

- `eras.ts` — the only sanctioned way to read the era table (`eraCount`, `eraAt`, `isFinalEra`).
  Nothing else should index `content.eras` directly.
- `eraEndRule.ts` — the era-end trigger behind an `EraEndRule` interface (design doc §9). The skeleton
  rule is `FixedTurnsEraEndRule`: an era lasts the `lengthInTurns` its content row declares. The rule is
  a pure predicate over `GameState` and lives in a module constant, never in state — behaviour is not
  serialized, which is what lets `replay` re-derive transitions at identical turns. The planned v2
  (research-threshold, or hybrid with the turn count as a ceiling) is a new implementation of this
  interface and nothing else.
- `transition.ts` — `applyEraEnd` advances the era and emits `EraEnded`. It never learns *why* the era
  ended. Called from `END_TURN` after rotation, so it can only fire on a round boundary: era is global
  state and every player enters the new era together. The final era never ends (design §6).

M5 hangs the rest of the succession flow off the same `EraEnded`: per-player `pendingChoice`, the
succession modal, and `CHOOSE_SUCCESSOR`.
