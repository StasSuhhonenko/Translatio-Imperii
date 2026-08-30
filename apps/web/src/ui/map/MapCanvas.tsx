'use client';

import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { Viewport } from 'pixi-viewport';
import { content } from '@historicism/content';
import {
  axialToPixel,
  pixelToAxial,
  computeVisibleTiles,
  hexKey,
} from '@historicism/engine';
import { PlaceholderArtProvider } from './TileArtProvider';
import { UnitArtProvider, ownerColor } from './UnitArtProvider';
import { drawSelection, drawFog } from './mapView';
import { useGameStore } from '../../store/gameStore';

const HEX_SIZE = 26;

/**
 * The PixiJS v8 canvas host (PLAN §6). The `Application` is created **once per session** and its dynamic
 * layers (fog, cities, units, selection) are redrawn from a Zustand subscription — never re-initialised
 * per command (which would leak WebGL contexts and thrash the GPU). A new game remounts this component
 * via a React `key`, so terrain — static within a session — is built a single time.
 *
 * StrictMode's dev double-mount is handled by the `disposed` flag guarding the async `init`. All React
 * UI stays as DOM overlays; nothing is built inside Pixi. Tile picking is math-based (`pixelToAxial`).
 */
export default function MapCanvas() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    let disposed = false;
    let app: Application | null = null;
    let tileProvider: PlaceholderArtProvider | null = null;
    let unitProvider: UnitArtProvider | null = null;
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

      const initial = useGameStore.getState().game;
      tileProvider = new PlaceholderArtProvider(application, content.terrain, HEX_SIZE);
      unitProvider = new UnitArtProvider(
        application,
        content.units.map((u) => u.id),
        HEX_SIZE,
      );
      const tiles = tileProvider;
      const units = unitProvider;

      const worldWidth = HEX_SIZE * Math.sqrt(3) * (initial.map.width + 1);
      const worldHeight = HEX_SIZE * 1.5 * (initial.map.height + 1);
      const viewport = new Viewport({
        screenWidth: host.clientWidth,
        screenHeight: host.clientHeight,
        worldWidth,
        worldHeight,
        events: application.renderer.events,
      });
      application.stage.addChild(viewport);
      viewport.drag().pinch().wheel().decelerate().clampZoom({ minScale: 0.35, maxScale: 3 });

      // One container/graphics per concern, in draw order: terrain → fog → cities → units → selection.
      const terrainLayer = new Container();
      initial.map.tiles.forEach((tile) => {
        const sprite = new Sprite(tiles.textureFor(tile.terrainId));
        const { x, y } = axialToPixel(tile.position, HEX_SIZE);
        sprite.anchor.set(0.5);
        sprite.position.set(x, y);
        terrainLayer.addChild(sprite);
      });
      viewport.addChild(terrainLayer);

      const fogLayer = new Graphics();
      viewport.addChild(fogLayer);
      const cityLayer = new Container();
      viewport.addChild(cityLayer);
      const unitLayer = new Container();
      viewport.addChild(unitLayer);
      const selectionLayer = new Graphics();
      viewport.addChild(selectionLayer);

      viewport.moveCenter(
        (HEX_SIZE * Math.sqrt(3) * (initial.map.width - 1)) / 2,
        (HEX_SIZE * 1.5 * (initial.map.height - 1)) / 2,
      );

      viewport.on('clicked', (event) => {
        const hex = pixelToAxial({ x: event.world.x, y: event.world.y }, HEX_SIZE);
        useGameStore.getState().clickTile(hex);
      });

      const ownerIndexOf = (ownerId: string): number =>
        Math.max(0, initial.players.findIndex((p) => p.id === ownerId));

      const clearContainer = (container: Container): void => {
        container.removeChildren().forEach((child) => child.destroy());
      };

      // Redraw the dynamic layers from current engine state — the UI only asks what it may see.
      const redraw = (): void => {
        const { game, localPlayerId, selectedHex } = useGameStore.getState();
        const player = game.players.find((p) => p.id === localPlayerId) ?? game.players[0]!;
        const visibleKeys = new Set(Object.keys(computeVisibleTiles(game, localPlayerId)));
        const explored = player.exploredTiles;

        drawFog(fogLayer, game.map.tiles, visibleKeys, explored, HEX_SIZE);

        // Cities: shown where the tile is remembered (visible or explored).
        clearContainer(cityLayer);
        Object.values(game.cities).forEach((city) => {
          const key = hexKey(city.position);
          if (!visibleKeys.has(key) && explored[key] !== true) {
            return;
          }
          const sprite = new Sprite(units.cityTexture());
          const { x, y } = axialToPixel(city.position, HEX_SIZE);
          sprite.anchor.set(0.5);
          sprite.position.set(x, y);
          sprite.scale.set(1.2);
          sprite.tint = ownerColor(ownerIndexOf(city.ownerId));
          cityLayer.addChild(sprite);
        });

        // Units: own units always; foreign units only while their tile is visible now.
        clearContainer(unitLayer);
        Object.values(game.units).forEach((unit) => {
          const own = unit.ownerId === localPlayerId;
          if (!own && !visibleKeys.has(hexKey(unit.position))) {
            return;
          }
          const sprite = new Sprite(units.textureForUnit(unit.typeId));
          const { x, y } = axialToPixel(unit.position, HEX_SIZE);
          sprite.anchor.set(0.5);
          sprite.position.set(x, y - HEX_SIZE * 0.1);
          sprite.tint = ownerColor(ownerIndexOf(unit.ownerId));
          sprite.alpha = own && unit.movementRemaining === 0 ? 0.55 : 1;
          unitLayer.addChild(sprite);
        });

        drawSelection(selectionLayer, selectedHex, HEX_SIZE);
      };

      redraw();
      unsubscribe = useGameStore.subscribe(redraw);
    };

    void init();

    return () => {
      disposed = true;
      unsubscribe?.();
      app?.destroy(true, { children: true, texture: false });
      app = null;
      tileProvider?.destroy();
      unitProvider?.destroy();
    };
  }, []);

  return <div ref={hostRef} className="map-host" />;
}
