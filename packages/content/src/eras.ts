import type { EraDef } from './schemas/era';

/**
 * The era table (M4). Array order is era order — index 0 is the game's first era, and each
 * `CivDef.eraIndex` points into this list.
 *
 * Deliberately only three eras: they cover exactly the civs the minimal Slavic roster authors
 * (`samo` era 0 → `moravia` era 1 → `bohemia`/`rus` era 2). Declaring the design doc's full era 0–7
 * table now would create eras no civ can be played in, and M5's succession would dead-end at the
 * first unpopulated era — the case the content validator is meant to make impossible. Eras 3–7 are
 * therefore authored in M6 alongside the civs that inhabit them.
 *
 * The last era never ends (design §6: "final era reached — no further transitions"), so its
 * `lengthInTurns` is inert; it is still declared so the table stays uniform as M6 extends it.
 */
export const eras: readonly EraDef[] = [
  { id: 'migration', name: 'Migration Age', lengthInTurns: 15 },
  { id: 'early-medieval', name: 'Early Medieval', lengthInTurns: 20 },
  { id: 'high-medieval', name: 'High Medieval', lengthInTurns: 25 },
];
