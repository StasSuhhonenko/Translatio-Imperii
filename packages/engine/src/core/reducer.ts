import { produce, castDraft } from 'immer';
import { contentIndex } from '@historicism/content';
import type { GameState, PlayerState } from './state';
import type { Command, CommandOf } from './commands';
import type { GameEvent, CommandRejectionReason } from './events';
import type { PlayerId } from './ids';
import { resolveMovement, unitMovement } from '../units/movement';
import { tickCity, playerScienceIncome } from '../cities/economy';
import { canFoundCityAt, cityNameFor } from '../cities/founding';
import { advanceResearch, isTechAvailable } from '../tech/research';
import { accumulateExplored } from '../visibility/visibility';
import { applyEraEnd } from '../era/transition';
import { openSuccessionChoices, applyCivSwitch } from '../succession/transition';

export interface ApplyResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

/** Build a rejection result: state is returned UNCHANGED (same reference) plus a `CommandRejected`. */
function rejected(state: GameState, command: Command, reason: CommandRejectionReason): ApplyResult {
  return { state, events: [{ type: 'CommandRejected', reason, command }] };
}

function playerOf(state: GameState, id: PlayerId): PlayerState {
  return state.players.find((p) => p.id === id)!;
}

/**
 * The one and only state transition (PLAN §3). Pure: same `(state, command)` ⇒ same result, with no
 * I/O and no hidden clock. Invalid commands leave state untouched and yield a `CommandRejected` event
 * — the engine never throws for game-rule violations.
 *
 * Authority (PLAN §3 invariant 1): every M3 command is turn-bound, so the issuer must be the active
 * player; commands additionally check ownership of the unit/city they name. In single-player these
 * checks are trivially satisfied — they exist so the M9 server gets authorization for free.
 */
export function applyCommand(state: GameState, command: Command): ApplyResult {
  if (!state.players.some((p) => p.id === command.issuerId)) {
    return rejected(state, command, 'UNKNOWN_PLAYER');
  }
  if (isTurnBound(command) && command.issuerId !== state.activePlayerId) {
    return rejected(state, command, 'NOT_YOUR_TURN');
  }

  switch (command.type) {
    case 'END_TURN':
      return endTurn(state, command);
    case 'MOVE_UNIT':
      return moveUnit(state, command);
    case 'FOUND_CITY':
      return foundCity(state, command);
    case 'SET_PRODUCTION':
      return setProduction(state, command);
    case 'SET_RESEARCH':
      return setResearch(state, command);
    case 'CHOOSE_SUCCESSOR':
      return chooseSuccessor(state, command);
  }
}

/**
 * Whether a command may only be issued on the issuer's own turn. Everything that acts on the shared
 * board is; `CHOOSE_SUCCESSOR` is not, because `pendingChoice` is per-player state (PLAN §3 invariant
 * 4). A player must be able to resolve their own succession while someone else is acting — that is what
 * "per-player, not global" has to mean once M9 makes the other players remote.
 */
function isTurnBound(command: Command): boolean {
  return command.type !== 'CHOOSE_SUCCESSOR';
}

/**
 * End the issuer's turn: run their city economy (growth + production) and research, refresh fog,
 * rotate, then resolve the era-end trigger. All cities tick off the same pre-tick snapshot, so
 * ordering is irrelevant to the result.
 */
function endTurn(state: GameState, command: CommandOf<'END_TURN'>): ApplyResult {
  const issuerId = command.issuerId;
  // A player owing a successor choice cannot advance the game until they make it (design §6 step 2).
  // The game is fully savable in this state.
  if (playerOf(state, issuerId).pendingChoice !== null) {
    return rejected(state, command, 'PENDING_CHOICE');
  }

  const events: GameEvent[] = [];
  const scienceIncome = playerScienceIncome(state, issuerId);

  const ticked = produce(state, (draft) => {
    Object.values(state.cities)
      .filter((city) => city.ownerId === issuerId)
      .forEach((city) => {
        const tick = tickCity(state, city);
        draft.cities[city.id] = tick.city;
        if (tick.grew) {
          events.push({ type: 'CityGrew', cityId: city.id, population: tick.city.population });
        }
        if (tick.producedUnitTypeId !== null) {
          const unitId = `u${draft.nextEntityId}`;
          draft.nextEntityId += 1;
          draft.units[unitId] = {
            id: unitId,
            ownerId: issuerId,
            typeId: tick.producedUnitTypeId,
            position: city.position,
            movementRemaining: 0,
          };
          events.push({
            type: 'UnitProduced',
            cityId: city.id,
            unitId,
            unitTypeId: tick.producedUnitTypeId,
          });
        }
      });

    const player = draft.players.find((p) => p.id === issuerId)!;
    const advance = advanceResearch(player.research, scienceIncome);
    player.research = castDraft(advance.research);
    if (advance.completedTechId !== null) {
      events.push({ type: 'TechResearched', playerId: issuerId, techId: advance.completedTechId });
    }
  });

  // Newly produced units can extend sight, so fold visibility in after the economy runs.
  const explored = accumulateExplored(ticked, issuerId);
  const finishedTurn = state.turn;

  const rotated = produce(ticked, (draft) => {
    draft.players.find((p) => p.id === issuerId)!.exploredTiles = explored;

    const idx = draft.players.findIndex((p) => p.id === draft.activePlayerId);
    const nextIdx = (idx + 1) % draft.players.length;
    if (nextIdx === 0) {
      draft.turn += 1;
      draft.eraTurnCounter += 1;
    }
    const newActiveId = draft.players[nextIdx]!.id;
    draft.activePlayerId = newActiveId;

    // The player about to act gets a fresh movement budget for all their units.
    Object.values(draft.units)
      .filter((unit) => unit.ownerId === newActiveId)
      .forEach((unit) => {
        unit.movementRemaining = unitMovement(unit.typeId);
      });
  });

  events.push({ type: 'TurnEnded', playerId: issuerId, turn: finishedTurn });

  // The era is evaluated after rotation, so it can only turn over on a round boundary — `eraTurnCounter`
  // moves only on a wrap, and every player therefore enters the new era together (M4).
  const era = applyEraEnd(rotated);
  events.push(...era.events);

  // A new era opens each player's succession choice (design §6 step 1). Comparing indices rather than
  // reading `era.events` keeps this honest about *what* changed rather than about what was announced.
  const afterEra =
    era.state.currentEraIndex === rotated.currentEraIndex
      ? era.state
      : openSuccessionChoices(era.state);

  events.push({ type: 'TurnStarted', playerId: afterEra.activePlayerId, turn: afterEra.turn });
  return { state: afterEra, events };
}

/**
 * Adopt a successor civilization (design §6 step 4). Not turn-bound — see `isTurnBound`.
 *
 * Any candidate the resolver offered is accepted: belief and behaviour will weight the *recommendation*
 * a later milestone shows, but eligibility is never gated (design §5.1, resolved — rule 4 has no
 * carve-outs). The only rejections are "you have no choice pending" and "that civ was not offered".
 */
function chooseSuccessor(state: GameState, command: CommandOf<'CHOOSE_SUCCESSOR'>): ApplyResult {
  const choice = playerOf(state, command.issuerId).pendingChoice;
  if (choice === null) {
    return rejected(state, command, 'NO_PENDING_CHOICE');
  }
  if (!choice.candidates.some((candidate) => candidate.civId === command.civId)) {
    return rejected(state, command, 'NOT_A_CANDIDATE');
  }
  return applyCivSwitch(state, command.issuerId, command.civId);
}

/**
 * Move a unit along `path` under its movement budget (M3), revealing fog as it goes. Movement into
 * unexplored tiles is allowed — that is how the map is discovered — so this validates the path's shape
 * and cost, not the issuer's sight of the destination.
 */
function moveUnit(state: GameState, command: CommandOf<'MOVE_UNIT'>): ApplyResult {
  const unit = state.units[command.unitId];
  if (unit === undefined) {
    return rejected(state, command, 'NO_SUCH_UNIT');
  }
  if (unit.ownerId !== command.issuerId) {
    return rejected(state, command, 'NOT_YOUR_UNIT');
  }

  const result = resolveMovement(state.map, unit.position, command.path, unit.movementRemaining);
  if (!result.ok) {
    return rejected(state, command, result.reason);
  }

  const from = unit.position;
  const moved = produce(state, (draft) => {
    const u = draft.units[command.unitId]!;
    u.position = result.to;
    u.movementRemaining -= result.spent;
  });
  const explored = accumulateExplored(moved, command.issuerId);
  const next = produce(moved, (draft) => {
    draft.players.find((p) => p.id === command.issuerId)!.exploredTiles = explored;
  });

  return { state: next, events: [{ type: 'UnitMoved', unitId: command.unitId, from, to: result.to }] };
}

/** Found a city on the settler's tile, consuming the settler and drawing a name from the civ pool. */
function foundCity(state: GameState, command: CommandOf<'FOUND_CITY'>): ApplyResult {
  const unit = state.units[command.unitId];
  if (unit === undefined) {
    return rejected(state, command, 'NO_SUCH_UNIT');
  }
  if (unit.ownerId !== command.issuerId) {
    return rejected(state, command, 'NOT_YOUR_UNIT');
  }
  if (!contentIndex.unitById.get(unit.typeId)?.canFoundCity) {
    return rejected(state, command, 'UNIT_CANNOT_FOUND');
  }
  if (!canFoundCityAt(state, unit.position)) {
    return rejected(state, command, 'CANNOT_FOUND_HERE');
  }

  const player = playerOf(state, command.issuerId);
  const cursor = player.cityNameCursors[player.civId] ?? 0;
  const name = cityNameFor(player.civId, cursor);
  const cityId = `c${state.nextEntityId}`;
  const position = unit.position;

  const founded = produce(state, (draft) => {
    draft.nextEntityId += 1;
    draft.cities[cityId] = {
      id: cityId,
      ownerId: command.issuerId,
      name,
      position,
      population: 1,
      foodStored: 0,
      production: null,
      productionStored: 0,
    };
    delete draft.units[command.unitId];
    const p = draft.players.find((pp) => pp.id === command.issuerId)!;
    p.cityNameCursors = { ...p.cityNameCursors, [p.civId]: cursor + 1 };
  });
  const explored = accumulateExplored(founded, command.issuerId);
  const next = produce(founded, (draft) => {
    draft.players.find((p) => p.id === command.issuerId)!.exploredTiles = explored;
  });

  return {
    state: next,
    events: [{ type: 'CityFounded', cityId, ownerId: command.issuerId, name, position }],
  };
}

/** Set a city's current production. Progress carries over; switching mid-build keeps banked production. */
function setProduction(state: GameState, command: CommandOf<'SET_PRODUCTION'>): ApplyResult {
  const city = state.cities[command.cityId];
  if (city === undefined) {
    return rejected(state, command, 'NO_SUCH_CITY');
  }
  if (city.ownerId !== command.issuerId) {
    return rejected(state, command, 'NOT_YOUR_CITY');
  }
  if (!contentIndex.unitById.has(command.item.unitTypeId)) {
    return rejected(state, command, 'UNKNOWN_UNIT_TYPE');
  }

  const next = produce(state, (draft) => {
    draft.cities[command.cityId]!.production = command.item;
  });
  return { state: next, events: [] };
}

/** Choose the issuer's current research. Switching techs resets banked progress (skeleton rule). */
function setResearch(state: GameState, command: CommandOf<'SET_RESEARCH'>): ApplyResult {
  const player = playerOf(state, command.issuerId);
  if (!isTechAvailable(player.research, command.techId)) {
    return rejected(state, command, 'TECH_UNAVAILABLE');
  }

  const next = produce(state, (draft) => {
    const p = draft.players.find((pp) => pp.id === command.issuerId)!;
    const keptProgress = p.research.currentTechId === command.techId ? p.research.progress : 0;
    p.research = { ...p.research, currentTechId: command.techId, progress: keptProgress };
  });
  return { state: next, events: [] };
}
