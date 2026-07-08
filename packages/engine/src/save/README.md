# save

Serialization and save-schema versioning. `GameState` is plain serializable data (no class instances),
so save/load is a straight JSON round-trip (M1). `saveVersion` + a migration scaffold let the schema
evolve; adding reserved fields later (e.g. legacy traits) is a cheap versioned migration (M7 fleshes out
slots, export/import, and migrations).
