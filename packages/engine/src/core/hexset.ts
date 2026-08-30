import type { HexCoord } from './coords';

/**
 * A serializable set of hexes — the storage form of fog-of-war `exploredTiles` (PLAN §3 invariant 8).
 *
 * A `Set`/`Map` would not survive a JSON round-trip, and `hashState` needs a stable serialization, so
 * the set is a plain record keyed by `"q,r"`. `canonicalStringify` sorts object keys, so the hash is
 * insertion-order-independent for free — two players who explored the same tiles in different orders
 * hash identically. Values are always `true`; the key's presence is the membership.
 */
export type HexKey = string;
export type HexCoordSet = Readonly<Record<HexKey, true>>;

export const EMPTY_HEX_SET: HexCoordSet = {};

export function hexKey(hex: HexCoord): HexKey {
  return `${hex.q},${hex.r}`;
}

export function parseHexKey(key: HexKey): HexCoord {
  const comma = key.indexOf(',');
  return { q: Number(key.slice(0, comma)), r: Number(key.slice(comma + 1)) };
}

export function hexSetHas(set: HexCoordSet, hex: HexCoord): boolean {
  return set[hexKey(hex)] === true;
}

/** Return a new set with every hex in `hexes` added (non-mutating). Returns `set` itself if none are new. */
export function hexSetAdd(set: HexCoordSet, hexes: readonly HexCoord[]): HexCoordSet {
  const additions = hexes.filter((hex) => set[hexKey(hex)] !== true);
  if (additions.length === 0) {
    return set;
  }
  const next: Record<HexKey, true> = { ...set };
  additions.forEach((hex) => {
    next[hexKey(hex)] = true;
  });
  return next;
}

export function hexSetCoords(set: HexCoordSet): HexCoord[] {
  return Object.keys(set).map(parseHexKey);
}

/** Union of two sets (non-mutating). Returns `base` unchanged when `other` adds nothing new. */
export function hexSetUnion(base: HexCoordSet, other: HexCoordSet): HexCoordSet {
  const additions = Object.keys(other).filter((key) => base[key] !== true);
  if (additions.length === 0) {
    return base;
  }
  const next: Record<HexKey, true> = { ...base };
  additions.forEach((key) => {
    next[key] = true;
  });
  return next;
}
