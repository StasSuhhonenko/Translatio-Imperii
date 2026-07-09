'use client';

import { content } from '@historicism/content';
import { tileAt } from '@historicism/engine';
import { useGameStore } from '../../store/gameStore';

/** Debug overlay (DOM, not Pixi): shows the map seed and the clicked tile's coords + terrain (M2). */
export default function DebugPanel() {
  const game = useGameStore((s) => s.game);
  const selectedHex = useGameStore((s) => s.selectedHex);

  const tile = selectedHex ? tileAt(game.map, selectedHex) : undefined;
  const terrain = tile ? content.terrain.find((t) => t.id === tile.terrainId) : undefined;

  return (
    <aside className="debug-panel">
      <h2>Debug</h2>
      <dl>
        <dt>Seed</dt>
        <dd>{game.seed}</dd>
        <dt>Map</dt>
        <dd>
          {game.map.width} × {game.map.height}
        </dd>
        <dt>Selected hex</dt>
        <dd>{selectedHex ? `q ${selectedHex.q}, r ${selectedHex.r}` : '—'}</dd>
        <dt>Terrain</dt>
        <dd>{terrain ? terrain.name : '—'}</dd>
      </dl>
      <p className="hint">Drag to pan · scroll to zoom · click a tile</p>
    </aside>
  );
}
