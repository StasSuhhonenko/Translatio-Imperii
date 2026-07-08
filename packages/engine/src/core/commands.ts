import type { PlayerId, UnitId } from './ids';
import type { HexCoord } from './coords';

/**
 * Commands are the ONLY way state changes. Every command names its `issuerId` — the engine never
 * infers "the" player (PLAN §3 invariant 1); authority is validated against it in `applyCommand`.
 *
 * The union grows one milestone at a time so `applyCommand`'s switch stays exhaustive at every step.
 * M1 handles `END_TURN` and `MOVE_UNIT`. Later: `FOUND_CITY`/`SET_PRODUCTION`/`SET_RESEARCH` (M3),
 * `CHOOSE_SUCCESSOR` (M5).
 */
export type Command = { readonly issuerId: PlayerId } & (
  | { readonly type: 'END_TURN' }
  | { readonly type: 'MOVE_UNIT'; readonly unitId: UnitId; readonly path: readonly HexCoord[] }
);

/** A command narrowed to a single `type`. */
export type CommandOf<T extends Command['type']> = Extract<Command, { type: T }>;
