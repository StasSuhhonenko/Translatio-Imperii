# core

The heart of the engine (M1): `GameState` types, the `Command` discriminated union (every command
carries `issuerId`), the `applyCommand` reducer (pure; Immer inside), and the `GameEvent` union that is
the engine's output channel. Invalid commands return unchanged state + a `CommandRejected` event —
the engine never throws for game-rule violations.
