import type { CivId, TechId, UnitTypeId } from '@historicism/content';
import type { Command } from './commands';
import type { PlayerId, UnitId, CityId } from './ids';
import type { HexCoord } from './coords';

/**
 * Why a command was rejected. Rejections are game-rule violations reported as events — the engine
 * never throws for them (PLAN §3). The union grows with the command set.
 */
export type CommandRejectionReason =
  | 'NOT_YOUR_TURN'
  | 'NO_SUCH_UNIT'
  | 'NOT_YOUR_UNIT'
  | 'EMPTY_PATH'
  | 'INVALID_PATH'
  | 'NO_MOVEMENT_LEFT'
  | 'CANNOT_FOUND_HERE'
  | 'UNIT_CANNOT_FOUND'
  | 'NO_SUCH_CITY'
  | 'NOT_YOUR_CITY'
  | 'UNKNOWN_UNIT_TYPE'
  | 'TECH_UNAVAILABLE'
  | 'UNKNOWN_PLAYER'
  | 'PENDING_CHOICE'
  | 'NO_PENDING_CHOICE'
  | 'NOT_A_CANDIDATE';

export interface CommandRejected {
  readonly type: 'CommandRejected';
  readonly reason: CommandRejectionReason;
  readonly command: Command;
}

export interface TurnEnded {
  readonly type: 'TurnEnded';
  readonly playerId: PlayerId;
  /** The round the player just finished. */
  readonly turn: number;
}

export interface TurnStarted {
  readonly type: 'TurnStarted';
  readonly playerId: PlayerId;
  readonly turn: number;
}

export interface UnitMoved {
  readonly type: 'UnitMoved';
  readonly unitId: UnitId;
  readonly from: HexCoord;
  readonly to: HexCoord;
}

export interface CityFounded {
  readonly type: 'CityFounded';
  readonly cityId: CityId;
  readonly ownerId: PlayerId;
  readonly name: string;
  readonly position: HexCoord;
}

export interface CityGrew {
  readonly type: 'CityGrew';
  readonly cityId: CityId;
  readonly population: number;
}

export interface UnitProduced {
  readonly type: 'UnitProduced';
  readonly cityId: CityId;
  readonly unitId: UnitId;
  readonly unitTypeId: UnitTypeId;
}

export interface TechResearched {
  readonly type: 'TechResearched';
  readonly playerId: PlayerId;
  readonly techId: TechId;
}

/**
 * An era ended and the next one began (M4). Global, not per-player: every player shares
 * `currentEraIndex`, and the transition fires once per round boundary, never once per player.
 *
 * This is the narrative beat the whole civ-switching mechanic hangs from — in M5 it is what sets each
 * player's `pendingChoice` and opens the succession modal (design §6). The final era never ends, so
 * this event never reports it.
 */
export interface EraEnded {
  readonly type: 'EraEnded';
  /** The era that just ended. */
  readonly endedEraIndex: number;
  /** The era now in progress — always `endedEraIndex + 1`. */
  readonly newEraIndex: number;
  /** The round on which the transition happened. */
  readonly turn: number;
}

/**
 * A player adopted a successor civilization (M5) — the narrative moment the whole mechanic exists for,
 * which the UI plays as such (design §6 step 5). Per-player, because each player resolves their own
 * succession; a two-player game at one era boundary produces two of these, in choice order.
 */
export interface CivSwitched {
  readonly type: 'CivSwitched';
  readonly playerId: PlayerId;
  readonly fromCivId: CivId;
  readonly toCivId: CivId;
  /** The era the player is entering under the new civ. */
  readonly eraIndex: number;
  readonly turn: number;
}

/**
 * The engine's output channel. The UI consumes events for animation/notifications; the future
 * recommendation engine will consume them too (PLAN §3) — which is why coverage should be complete
 * even where nothing listens yet. Events are facts about what happened; they are never re-applied to
 * state.
 */
export type GameEvent =
  | CommandRejected
  | TurnEnded
  | TurnStarted
  | UnitMoved
  | CityFounded
  | CityGrew
  | UnitProduced
  | TechResearched
  | EraEnded
  | CivSwitched;
