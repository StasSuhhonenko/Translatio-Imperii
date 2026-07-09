import type { Graphics } from 'pixi.js';
import { axialToPixel, type HexCoord } from '@historicism/engine';

/** Corner vertices (flat `[x0, y0, x1, y1, …]`) of a pointy-top hexagon centered at the origin. */
export function hexPolygon(size: number): number[] {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return [size * Math.cos(angle), size * Math.sin(angle)];
  }).flat();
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
