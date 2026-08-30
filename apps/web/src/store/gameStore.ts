import { create } from 'zustand';
import { contentIndex } from '@historicism/content';
import type { CivId, TechId } from '@historicism/content';
import {
  createGame,
  applyCommand,
  findPath,
  tileAt,
  computeVisibleTiles,
  eraAt,
  hexKey,
  type GameState,
  type HexCoord,
  type PlayerId,
  type UnitId,
  type CityId,
  type Command,
  type GameEvent,
  type ProductionItem,
} from '@historicism/engine';

/**
 * The Zustand store: a thin bridge between the engine and React (PLAN §3). It owns `localPlayerId`
 * — the answer to "which player am I" that every selector/panel reads through — so hot-seat,
 * spectating, and remote play later differ only in what sets it and where commands go.
 *
 * The engine stays the source of truth: every mutation is a `Command` fed through `applyCommand`, and
 * the resulting `GameState` replaces the old one. The store never mutates game state directly. Command
 * rejections are surfaced as a transient `notice` (and logged) rather than thrown — the engine reports
 * rule violations as events, and the UI just narrates them.
 */
const DEFAULT_MAP = { width: 26, height: 18 };
const DEFAULT_SEED = 'translatio';
const LOCAL_PLAYER: PlayerId = 'p1';
const LOCAL_CIV = 'samo';

function makeGame(seed: string, width: number, height: number): GameState {
  return createGame({
    seed,
    players: [{ id: LOCAL_PLAYER, civId: LOCAL_CIV }],
    map: { width, height },
  });
}

/** The HUD line for an era transition, resolving both era indices to their authored names. */
function eraEndNotice(endedIndex: number, newIndex: number): string {
  const ended = eraAt(endedIndex);
  const started = eraAt(newIndex);
  const from = ended ? ended.name : `Era ${endedIndex + 1}`;
  const to = started ? started.name : `Era ${newIndex + 1}`;
  return `The ${from} has ended. The ${to} begins.`;
}

/** An own unit standing on `hex`, if any (used for click-to-select). */
function ownUnitAt(game: GameState, playerId: PlayerId, hex: HexCoord): UnitId | null {
  const found = Object.values(game.units).find(
    (unit) => unit.ownerId === playerId && unit.position.q === hex.q && unit.position.r === hex.r,
  );
  return found ? found.id : null;
}

export interface GameStore {
  game: GameState;
  localPlayerId: PlayerId;
  selectedHex: HexCoord | null;
  selectedUnitId: UnitId | null;
  /** Transient message (e.g. a rejected command's reason); cleared by the next action. */
  notice: string | null;

  newGame: (options: { seed: string; width: number; height: number }) => void;
  clickTile: (hex: HexCoord) => void;
  selectUnit: (unitId: UnitId) => void;
  moveSelectedTo: (hex: HexCoord) => void;
  foundCity: () => void;
  setProduction: (cityId: CityId, item: ProductionItem) => void;
  setResearch: (techId: TechId) => void;
  chooseSuccessor: (civId: CivId) => void;
  endTurn: () => void;
}

export const useGameStore = create<GameStore>((set, get) => {
  /** Apply a command through the engine; replace state or surface the rejection. Returns its events. */
  function dispatch(command: Command): readonly GameEvent[] {
    const { game } = get();
    const result = applyCommand(game, command);
    const rejection = result.events.find((e) => e.type === 'CommandRejected');
    if (rejection && rejection.type === 'CommandRejected') {
      set({ notice: rejection.reason });
      return result.events;
    }
    set({ game: result.state, notice: null });
    return result.events;
  }

  return {
    game: makeGame(DEFAULT_SEED, DEFAULT_MAP.width, DEFAULT_MAP.height),
    localPlayerId: LOCAL_PLAYER,
    selectedHex: null,
    selectedUnitId: null,
    notice: null,

    newGame: ({ seed, width, height }) =>
      set({
        game: makeGame(seed, width, height),
        selectedHex: null,
        selectedUnitId: null,
        notice: null,
      }),

    clickTile: (hex) => {
      const { game, localPlayerId, selectedUnitId } = get();
      if (tileAt(game.map, hex) === undefined) {
        return;
      }
      const unitHere = ownUnitAt(game, localPlayerId, hex);
      if (unitHere) {
        set({ selectedUnitId: unitHere, selectedHex: hex, notice: null });
        return;
      }
      // A selected unit + a click on empty ground = a move order.
      if (selectedUnitId && game.units[selectedUnitId]) {
        get().moveSelectedTo(hex);
        return;
      }
      set({ selectedHex: hex, notice: null });
    },

    selectUnit: (unitId) => {
      const unit = get().game.units[unitId];
      set({ selectedUnitId: unitId, selectedHex: unit ? unit.position : null, notice: null });
    },

    moveSelectedTo: (hex) => {
      const { game, selectedUnitId } = get();
      if (!selectedUnitId) {
        return;
      }
      const unit = game.units[selectedUnitId];
      if (!unit) {
        return;
      }
      const path = findPath(game.map, unit.position, hex);
      if (path === null || path.length === 0) {
        set({ notice: 'No path to that tile.', selectedHex: hex });
        return;
      }
      dispatch({ issuerId: unit.ownerId, type: 'MOVE_UNIT', unitId: selectedUnitId, path });
      const moved = get().game.units[selectedUnitId];
      set({ selectedHex: moved ? moved.position : hex });
    },

    foundCity: () => {
      const { game, selectedUnitId } = get();
      if (!selectedUnitId) {
        return;
      }
      const unit = game.units[selectedUnitId];
      if (!unit) {
        return;
      }
      const events = dispatch({ issuerId: unit.ownerId, type: 'FOUND_CITY', unitId: selectedUnitId });
      const founded = events.find((e) => e.type === 'CityFounded');
      if (founded && founded.type === 'CityFounded') {
        set({ selectedUnitId: null, selectedHex: founded.position });
      }
    },

    setProduction: (cityId, item) => {
      const { localPlayerId } = get();
      dispatch({ issuerId: localPlayerId, type: 'SET_PRODUCTION', cityId, item });
    },

    setResearch: (techId) => {
      const { localPlayerId } = get();
      dispatch({ issuerId: localPlayerId, type: 'SET_RESEARCH', techId });
    },

    /**
     * Adopt a successor (M5). Deliberately not gated on whose turn it is — resolving your own
     * `pendingChoice` is per-player state, and the engine accepts it out of turn (invariant 4).
     */
    chooseSuccessor: (civId) => {
      const { localPlayerId } = get();
      const events = dispatch({ issuerId: localPlayerId, type: 'CHOOSE_SUCCESSOR', civId });
      const switched = events.find((e) => e.type === 'CivSwitched');
      if (switched && switched.type === 'CivSwitched') {
        const civ = contentIndex.civById.get(switched.toCivId);
        set({ notice: `Your people are now ${civ ? civ.name : switched.toCivId}.` });
      }
    },

    endTurn: () => {
      const { game, localPlayerId } = get();
      if (game.activePlayerId !== localPlayerId) {
        return;
      }
      const events = dispatch({ issuerId: localPlayerId, type: 'END_TURN' });
      set({ selectedUnitId: null });

      // Narrate the era turning over. When it opened a successor choice the modal takes over from here.
      const eraEnded = events.find((e) => e.type === 'EraEnded');
      if (eraEnded && eraEnded.type === 'EraEnded') {
        set({ notice: eraEndNotice(eraEnded.endedEraIndex, eraEnded.newEraIndex) });
      }
    },
  };
});

/** The local player's state, for panels/selectors. */
export function selectLocalPlayer(store: GameStore) {
  return store.game.players.find((p) => p.id === store.localPlayerId) ?? store.game.players[0]!;
}

/** The set of tiles the local player can currently see, as `"q,r"` keys. */
export function localVisibleKeys(game: GameState, playerId: PlayerId): ReadonlySet<string> {
  return new Set(Object.keys(computeVisibleTiles(game, playerId)));
}

export { hexKey };
