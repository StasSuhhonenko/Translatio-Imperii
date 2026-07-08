# ui/panels

Context panels — city, unit, and tech — as DOM overlays (M3). Each reads engine state through the store
for `localPlayerId` and dispatches `Command`s (`SET_PRODUCTION`, `SET_RESEARCH`, `MOVE_UNIT`, …).
