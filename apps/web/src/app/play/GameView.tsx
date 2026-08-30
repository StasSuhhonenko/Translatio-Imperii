'use client';

import dynamic from 'next/dynamic';
import { useGameStore } from '../../store/gameStore';
import Hud from '../../ui/hud/Hud';
import SelectionPanel from '../../ui/panels/SelectionPanel';
import ResearchPanel from '../../ui/panels/ResearchPanel';
import SuccessionModal from '../../ui/succession/SuccessionModal';

// PixiJS is WebGL/DOM-only, so the canvas host is client-only (never server-rendered).
const MapCanvas = dynamic(() => import('../../ui/map/MapCanvas'), { ssr: false });

/**
 * The /play shell (M3): the Pixi map canvas with DOM overlays for HUD and panels. The canvas is keyed by
 * the session (seed + map size), so starting a new game fully remounts it — rebuilding static terrain —
 * while in-game commands only redraw the canvas's dynamic layers via the store subscription.
 */
export default function GameView() {
  const game = useGameStore((s) => s.game);
  const sessionKey = `${game.seed}:${game.map.width}x${game.map.height}`;

  return (
    <div className="game-view">
      <MapCanvas key={sessionKey} />
      <Hud />
      <SelectionPanel />
      <ResearchPanel />
      <SuccessionModal />
    </div>
  );
}
