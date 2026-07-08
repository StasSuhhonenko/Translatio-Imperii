import type { GameState } from '../core/state';

/**
 * Canonical JSON: a deterministic, key-order-independent serialization (object keys sorted
 * recursively; array order preserved). Two states that are structurally equal produce byte-identical
 * strings regardless of the order keys were inserted — the property `hashState` relies on so that
 * M9 desync detection can't false-positive on incidental key ordering.
 */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const body = Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalStringify(record[key])}`)
    .join(',');
  return `{${body}}`;
}

/**
 * cyrb53 — a fast, well-distributed non-cryptographic hash. Pure arithmetic (no crypto, no I/O),
 * which keeps the engine a sealed clock. Returns a stable 53-bit hex string.
 */
function cyrb53(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const combined = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return combined.toString(16).padStart(14, '0');
}

/**
 * A stable hash of game state. Same state ⇒ same hash; different state ⇒ (almost certainly) different
 * hash. Used for the determinism test from M1 and for M9 desync detection (PLAN §3 invariant 5).
 */
export function hashState(state: GameState): string {
  return cyrb53(canonicalStringify(state));
}
