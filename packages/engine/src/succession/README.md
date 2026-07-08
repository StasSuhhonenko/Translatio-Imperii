# succession

The flagship civ-switching feature (M5) — **skeleton scope only**: no scoring, no behavior tracking, no
legacy traits (PLAN §5, design doc §5). `SuccessionResolver.getCandidates(state, playerId)` returns the
current civ's successors in-sphere at the next era, plus any `injectedCandidates`. `applyCivSwitch`
appends to `civPath`, swaps `civId`, and applies the city-name policy (old cities keep names; new cities
draw from the new pool). The only reserved seams: the optional `recommendation` field on
`SuccessionCandidate`, and candidate assembly staying behind the resolver.
