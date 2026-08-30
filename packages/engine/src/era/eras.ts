import { content } from '@historicism/content';
import type { EraDef } from '@historicism/content';

/**
 * Era lookups over the authored era table (M4). `GameState.currentEraIndex` is a position in
 * `content.eras`, so these are the engine's only sanctioned way to turn that number into meaning —
 * nothing else should index the array directly.
 */

/** How many eras the content declares. Always ≥ 1 (the registry schema enforces it). */
export function eraCount(): number {
  return content.eras.length;
}

/** The era at `index`, or `undefined` if the index is outside the authored table. */
export function eraAt(index: number): EraDef | undefined {
  return content.eras[index];
}

/**
 * True when `index` is the last authored era — the one that never ends (design §6: "final era
 * reached: no further transitions; play continues in the last civ"). An index past the end of the
 * table counts as final too, so a malformed state can never trigger an endless run of era advances.
 */
export function isFinalEra(index: number): boolean {
  return index >= eraCount() - 1;
}
