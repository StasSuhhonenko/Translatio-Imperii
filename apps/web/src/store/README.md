# store

The Zustand store: a **thin bridge** subscribing to engine snapshots and dispatching `Command`s
through `applyCommand`. It owns `localPlayerId` — the answer to "which player am I" — and every
selector and panel reads through it (PLAN §3.3). Hot-seat, spectating, and remote play differ only in
what sets `localPlayerId` and where commands go. First wired up in M2.
