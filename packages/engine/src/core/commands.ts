import type { CivId, TechId } from '@historicism/content';
import type { PlayerId, UnitId, CityId } from './ids';
import type { HexCoord } from './coords';
import type { ProductionItem } from './state';

/**
 * Commands are the ONLY way state changes. Every command names its `issuerId` — the engine never
 * infers "the" player (PLAN §3 invariant 1); authority is validated against it in `applyCommand`.
 *
 * The union grows one milestone at a time so `applyCommand`'s switch stays exhaustive at every step.
 * M1: `END_TURN`, `MOVE_UNIT`. M3 adds `FOUND_CITY`, `SET_PRODUCTION`, `SET_RESEARCH`. M5 adds
 * `CHOOSE_SUCCESSOR`.
 *
 * Every command here except `CHOOSE_SUCCESSOR` is turn-bound (see `applyCommand`): resolving your own
 * `pendingChoice` is per-player state, not a turn action.
 */
export type Command = { readonly issuerId: PlayerId } & (
  | { readonly type: 'END_TURN' }
  | { readonly type: 'MOVE_UNIT'; readonly unitId: UnitId; readonly path: readonly HexCoord[] }
  | { readonly type: 'FOUND_CITY'; readonly unitId: UnitId }
  | { readonly type: 'SET_PRODUCTION'; readonly cityId: CityId; readonly item: ProductionItem }
  | { readonly type: 'SET_RESEARCH'; readonly techId: TechId }
  | { readonly type: 'CHOOSE_SUCCESSOR'; readonly civId: CivId }
);

/** A command narrowed to a single `type`. */
export type CommandOf<T extends Command['type']> = Extract<Command, { type: T }>;
