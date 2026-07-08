/**
 * Axial hex coordinate (pointy-top). The coordinate *type* lives here in `core` because commands
 * and unit state reference positions from M1 onward; the hex *math* (neighbors, distance, range,
 * pixel↔axial conversion) lands in `map/hex.ts` in M2 and imports this type.
 */
export interface HexCoord {
  readonly q: number;
  readonly r: number;
}
