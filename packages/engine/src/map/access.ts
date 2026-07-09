import type { MapState, TileState } from '../core/state';
import type { HexCoord } from '../core/coords';
import { axialToOffset } from './hex';

/** Whether a hex falls inside the rectangular map. */
export function inBounds(map: MapState, hex: HexCoord): boolean {
  const { col, row } = axialToOffset(hex);
  return col >= 0 && col < map.width && row >= 0 && row < map.height;
}

/** The tile at a hex, or `undefined` if it is outside the map. */
export function tileAt(map: MapState, hex: HexCoord): TileState | undefined {
  if (!inBounds(map, hex)) {
    return undefined;
  }
  const { col, row } = axialToOffset(hex);
  return map.tiles[row * map.width + col];
}
