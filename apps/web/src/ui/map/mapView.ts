import type { Graphics } from 'pixi.js';
import { axialToPixel, hexKey, type HexCoord, type TileState } from '@historicism/engine';

/** Corner vertices (flat `[x0, y0, x1, y1, …]`) of a pointy-top hexagon centered at the origin. */
export function hexPolygon(size: number): number[] {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return [size * Math.cos(angle), size * Math.sin(angle)];
  }).flat();
}

/** The hexagon translated to a world-space center — for drawing many hexes on one `Graphics`. */
function hexPolygonAt(cx: number, cy: number, size: number): number[] {
  return hexPolygon(size).map((value, i) => (i % 2 === 0 ? value + cx : value + cy));
}

/** Redraw the selection highlight over `hex` (or clear it when `null`). */
export function drawSelection(graphics: Graphics, hex: HexCoord | null, size: number): void {
  graphics.clear();
  if (!hex) {
    return;
  }
  const { x, y } = axialToPixel(hex, size);
  graphics.position.set(x, y);
  graphics.poly(hexPolygon(size)).stroke({ width: 3, color: 0xf4d35e, alpha: 0.95 });
}

/**
 * Fog of war overlay (PLAN §3 invariant 8, rendered): the engine decides what the local player can see;
 * this only paints the result. Three tile states — visible (nothing drawn), explored-but-not-visible
 * (dimmed so remembered terrain shows through), and unexplored (near-opaque). One `Graphics` for the
 * whole layer keeps it a single batched draw, redrawn whenever visibility changes.
 */
export function drawFog(
  graphics: Graphics,
  tiles: readonly TileState[],
  visibleKeys: ReadonlySet<string>,
  exploredKeys: Readonly<Record<string, true>>,
  size: number,
): void {
  graphics.clear();
  tiles.forEach((tile) => {
    const key = hexKey(tile.position);
    if (visibleKeys.has(key)) {
      return; // fully visible — no fog
    }
    const explored = exploredKeys[key] === true;
    const { x, y } = axialToPixel(tile.position, size);
    graphics
      .poly(hexPolygonAt(x, y, size))
      .fill({ color: 0x05070a, alpha: explored ? 0.5 : 0.93 });
  });
}
