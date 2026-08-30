# succession

The flagship civ-switching feature (M5) — **skeleton scope only**: no scoring, no behaviour tracking,
no legacy traits (PLAN §5, design doc §5 and §7).

- `resolver.ts` — `SuccessionResolver.getCandidates(state, playerId)` returns the current civ's
  in-sphere successors playable in the era just entered, followed by any `injectedCandidates`. Results
  are **unranked, in sphere-file data order**; every graph-eligible successor is always choosable
  (design §5.1 — belief weights recommendations, it never gates eligibility). Assembly stays behind the
  class so a future `ScoringStrategy` can sort or annotate without any caller changing.
- `transition.ts` — `openSuccessionChoices` sets each player's `pendingChoice` after an era turns over;
  `applyCivSwitch` closes the outgoing tenure in `civPath`, opens the successor's, swaps `civId`, and
  clears the choice. Nothing is re-stamped onto cities: yields read traits at computation time
  (design §7) and `cityNameCursors` is keyed by civ (design §8), so both policies fall out for free.

The only reserved seams, and nothing more: the optional `recommendation` field on `SuccessionCandidate`
(`RecommendationInfo` is deliberately the empty object type), and `GameState.injectedCandidates` for the
still-open forced cross-sphere question. Nothing writes either one.
