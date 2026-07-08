# visibility

Fog of war as an **engine system, not a rendering trick** (M3, PLAN §3 invariant 8). Per-player
visible-now is computed from unit/city sight ranges; `exploredTiles` accumulates in `PlayerState`.
Deterministic and serialized like all state. The UI _asks_ the engine what `localPlayerId` can see; it
never decides. This is also the single choke point for M9's information rules.
