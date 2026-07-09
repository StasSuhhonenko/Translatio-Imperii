'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import DebugPanel from '../../ui/panels/DebugPanel';

// PixiJS is WebGL/DOM-only, so the canvas host is client-only (never server-rendered).
const MapCanvas = dynamic(() => import('../../ui/map/MapCanvas'), { ssr: false });

const MAP_WIDTH = 26;
const MAP_HEIGHT = 18;

export default function GameView() {
  const game = useGameStore((s) => s.game);
  const newGame = useGameStore((s) => s.newGame);
  const [seed, setSeed] = useState(game.seed);

  return (
    <div className="game-view">
      <MapCanvas game={game} />
      <div className="hud">
        <Link className="hud-link" href="/">
          ← Menu
        </Link>
        <form
          className="seed-form"
          onSubmit={(event) => {
            event.preventDefault();
            newGame({ seed, width: MAP_WIDTH, height: MAP_HEIGHT });
          }}
        >
          <input
            aria-label="Map seed"
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
            placeholder="seed"
          />
          <button type="submit">Generate</button>
        </form>
      </div>
      <DebugPanel />
    </div>
  );
}
