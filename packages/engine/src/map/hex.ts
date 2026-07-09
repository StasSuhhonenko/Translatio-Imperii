import type { HexCoord } from '../core/coords';

/**
 * Hex grid math — pointy-top, axial coordinates. This module is the single home for all coordinate
 * math (PLAN §6): neighbors, distance, range, offset⇄axial, and pixel⇄axial conversions. It is pure
 * and has no rendering dependency, so the same functions serve map generation (engine) and tile
 * picking (web). Conventions follow redblobgames' hex guide.
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Rectangular-map storage coordinate (odd-r offset: odd rows shifted right). */
export interface OffsetCoord {
  readonly col: number;
  readonly row: number;
}

const SQRT3 = Math.sqrt(3);

/** The six axial neighbor directions (pointy-top). */
const AXIAL_DIRECTIONS: readonly HexCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

/** Inclusive integer range `[startInclusive, endInclusive]`. */
export function range(startInclusive: number, endInclusive: number): number[] {
  const length = Math.max(0, endInclusive - startInclusive + 1);
  return Array.from({ length }, (_, i) => startInclusive + i);
}

export function axialAdd(a: HexCoord, b: HexCoord): HexCoord {
  return { q: a.q + b.q, r: a.r + b.r };
}

export function axialEquals(a: HexCoord, b: HexCoord): boolean {
  return a.q === b.q && a.r === b.r;
}

/** The six neighbors of a hex, in direction order. */
export function neighbors(hex: HexCoord): HexCoord[] {
  return AXIAL_DIRECTIONS.map((direction) => axialAdd(hex, direction));
}

/** Grid distance between two hexes (number of steps). */
export function axialDistance(a: HexCoord, b: HexCoord): number {
  return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

/** All hexes within `radius` steps of `center` (includes the center at radius 0). */
export function hexesInRange(center: HexCoord, radius: number): HexCoord[] {
  return range(-radius, radius).flatMap((dq) => {
    const rLow = Math.max(-radius, -dq - radius);
    const rHigh = Math.min(radius, -dq + radius);
    return range(rLow, rHigh).map((dr) => ({ q: center.q + dq, r: center.r + dr }));
  });
}

/** Round fractional axial coordinates to the nearest hex (via cube rounding). */
export function axialRound(fractional: { q: number; r: number }): HexCoord {
  const x = fractional.q;
  const z = fractional.r;
  const y = -x - z;

  let rx = Math.round(x);
  let ry = Math.round(y);
  let rz = Math.round(z);

  const dx = Math.abs(rx - x);
  const dy = Math.abs(ry - y);
  const dz = Math.abs(rz - z);

  if (dx > dy && dx > dz) {
    rx = -ry - rz;
  } else if (dy > dz) {
    ry = -rx - rz;
  } else {
    rz = -rx - ry;
  }

  return { q: rx, r: rz };
}

/** Center pixel of a hex (pointy-top). `size` is the circumradius (center → corner). */
export function axialToPixel(hex: HexCoord, size: number): Point {
  return {
    x: size * SQRT3 * (hex.q + hex.r / 2),
    y: size * 1.5 * hex.r,
  };
}

/** Nearest hex to a pixel point (pointy-top). Inverse of `axialToPixel` + rounding. */
export function pixelToAxial(point: Point, size: number): HexCoord {
  const q = ((SQRT3 / 3) * point.x - (1 / 3) * point.y) / size;
  const r = ((2 / 3) * point.y) / size;
  return axialRound({ q, r });
}

/** Axial → odd-r offset (rectangular storage coordinate). */
export function axialToOffset(hex: HexCoord): OffsetCoord {
  return {
    col: hex.q + (hex.r - (hex.r & 1)) / 2,
    row: hex.r,
  };
}

/** Odd-r offset → axial. */
export function offsetToAxial(offset: OffsetCoord): HexCoord {
  return {
    q: offset.col - (offset.row - (offset.row & 1)) / 2,
    r: offset.row,
  };
}
