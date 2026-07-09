'use client';

import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { Viewport } from 'pixi-viewport';
import { content } from '@historicism/content';
import {
  axialToPixel,
  pixelToAxial,
  tileAt,
  type GameState,
  type HexCoord,
} from '@historicism/engine';
import { PlaceholderArtProvider } from './TileArtProvider';
import { drawSelection } from './mapView';
import { useGameStore } from '../../store/gameStore';

const HEX_SIZE = 26;

/**
 * The PixiJS v8 canvas host (PLAN §6). One `Application` per mount, created in an effect and fully
 * destroyed on cleanup — so React StrictMode's dev double-mount can't leak a WebGL context (the async
 * `init` is guarded by a `disposed` flag). All React UI stays as DOM overlays; nothing is built inside
 * Pixi. Tile picking is math-based: pixi-viewport reports world coordinates on a click, which the
 * engine's `pixelToAxial` turns into a hex — no per-tile interactive sprites.
 */
export default function MapCanvas({ game }: { game: GameState }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    let disposed = false;
    let app: Application | null = null;
    let provider: PlaceholderArtProvider | null = null;
    let unsubscribe: (() => void) | null = null;

    const init = async (): Promise<void> => {
      const application = new Application();
      await application.init({
        background: 0x0e1116,
        resizeTo: host,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio || 1,
      });
      if (disposed) {
        application.destroy(true, { children: true, texture: true });
        return;
      }
      app = application;
      host.appendChild(application.canvas);

      const artProvider = new PlaceholderArtProvider(application, content.terrain, HEX_SIZE);
      provider = artProvider;

      const worldWidth = HEX_SIZE * Math.sqrt(3) * (game.map.width + 1);
      const worldHeight = HEX_SIZE * 1.5 * (game.map.height + 1);
      const viewport = new Viewport({
        screenWidth: host.clientWidth,
        screenHeight: host.clientHeight,
        worldWidth,
        worldHeight,
        events: application.renderer.events,
      });
      application.stage.addChild(viewport);
      viewport.drag().pinch().wheel().decelerate().clampZoom({ minScale: 0.35, maxScale: 3 });

      // One container per concern; sprites share terrain textures so Pixi batches the draw calls.
      const terrainLayer = new Container();
      game.map.tiles.forEach((tile) => {
        const sprite = new Sprite(artProvider.textureFor(tile.terrainId));
        const { x, y } = axialToPixel(tile.position, HEX_SIZE);
        sprite.anchor.set(0.5);
        sprite.position.set(x, y);
        terrainLayer.addChild(sprite);
      });
      viewport.addChild(terrainLayer);

      const selectionLayer = new Graphics();
      viewport.addChild(selectionLayer);

      viewport.moveCenter(
        (HEX_SIZE * Math.sqrt(3) * (game.map.width - 1)) / 2,
        (HEX_SIZE * 1.5 * (game.map.height - 1)) / 2,
      );

      viewport.on('clicked', (event) => {
        const hex = pixelToAxial({ x: event.world.x, y: event.world.y }, HEX_SIZE);
        useGameStore.getState().selectHex(tileAt(game.map, hex) ? hex : null);
      });

      const renderSelection = (hex: HexCoord | null): void =>
        drawSelection(selectionLayer, hex, HEX_SIZE);
      renderSelection(useGameStore.getState().selectedHex);
      unsubscribe = useGameStore.subscribe((state) => renderSelection(state.selectedHex));
    };

    void init();

    return () => {
      disposed = true;
      unsubscribe?.();
      // Destroy children first (texture: false), then free the provider's shared textures.
      app?.destroy(true, { children: true, texture: false });
      app = null;
      provider?.destroy();
    };
  }, [game]);

  return <div ref={hostRef} className="map-host" />;
}
