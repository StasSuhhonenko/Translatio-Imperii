# log

Command log, replay, and state hashing — **first-class from M1** (PLAN §3 invariant 5):
`CommandLog` (append accepted commands), `replay(seed, log)` (rebuild identical state), and
`hashState(state)` (stable hash). The determinism test is expressed through these utilities, so the
exact code M9 uses for relay, reconnect, and desync detection is exercised by CI from the first milestone.
