# ai

`AIController` interface + one minimal heuristic implementation (M7). **AI is just another command
issuer** (PLAN §3 invariant 7): it produces `Command`s fed through the same `applyCommand` — no
privileged mutation path. A remote player is architecturally identical. The skeleton AI expands, builds,
and researches just enough to make the map feel alive; it is not a competent opponent and keeps its
starting civ (design doc §11).
