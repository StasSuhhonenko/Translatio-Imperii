import type { TechId, UnitTypeId } from '@historicism/content';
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
  | 'TECH_UNAVAILABLE';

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
 * The engine's output channel. The UI consumes events for animation/notifications; the future
 * recommendation engine will consume them too (PLAN §3) — which is why coverage should be complete
 * even where nothing listens yet. Events are facts about what happened; they are never re-applied to
 * state. The union grows per milestone (EraEnded, CivSwitched, … arrive with M4/M5).
 */
export type GameEvent =
  | CommandRejected
  | TurnEnded
  | TurnStarted
  | UnitMoved
  | CityFounded
  | CityGrew
  | UnitProduced
  | TechResearched;
