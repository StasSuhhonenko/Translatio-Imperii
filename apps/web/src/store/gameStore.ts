import { create } from 'zustand';
import { createGame, type GameState, type HexCoord, type PlayerId } from '@historicism/engine';

/**
 * The Zustand store: a thin bridge between the engine and React (PLAN §3). It owns `localPlayerId`
 * — the answer to "which player am I" that every selector/panel reads through — so hot-seat,
 * spectating, and remote play later differ only in what sets it and where commands go.
 *
 * The engine stays the source of truth: the store holds a `GameState` produced by the engine and
 * (from M3) will dispatch `Command`s through `applyCommand`. For M2 it holds the generated map and
 * the currently-selected hex.
 */
const DEFAULT_MAP = { width: 26, height: 18 };
const DEFAULT_SEED = 'translatio';
const LOCAL_PLAYER: PlayerId = 'p1';

function makeGame(seed: string, width: number, height: number): GameState {
  return createGame({
    seed,
    players: [{ id: LOCAL_PLAYER, civId: 'samo' }],
    map: { width, height },
  });
}

export interface GameStore {
  game: GameState;
  localPlayerId: PlayerId;
  selectedHex: HexCoord | null;
  newGame: (options: { seed: string; width: number; height: number }) => void;
  selectHex: (hex: HexCoord | null) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  game: makeGame(DEFAULT_SEED, DEFAULT_MAP.width, DEFAULT_MAP.height),
  localPlayerId: LOCAL_PLAYER,
  selectedHex: null,
  newGame: ({ seed, width, height }) =>
    set({ game: makeGame(seed, width, height), selectedHex: null }),
  selectHex: (selectedHex) => set({ selectedHex }),
}));
