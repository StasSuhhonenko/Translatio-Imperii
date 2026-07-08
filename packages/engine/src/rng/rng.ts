/**
 * Seeded deterministic RNG.
 *
 * The RNG state is plain, serializable data and lives *inside* `GameState`, so advancing the RNG is a
 * state transition — this is precisely what makes "same seed + same commands ⇒ identical state" hold
 * (PLAN §3). There is no `Math.random` anywhere in the engine (lint-enforced); `Math.imul`/`Math.floor`
 * are ordinary pure arithmetic and are fine.
 *
 * Algorithm: mulberry32 (a compact, well-distributed 32-bit generator) seeded from an arbitrary
 * string via an xmur3 hash.
 */
export interface RngState {
  /** Internal 32-bit generator state. */
  readonly a: number;
}

function xmur3(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Derive an initial RNG state from a seed string. Pure. */
export function seedRng(seed: string): RngState {
  return { a: xmur3(seed) };
}

/** Advance the generator once, returning a uint32 and the next state. Pure. */
export function nextUint32(state: RngState): { value: number; state: RngState } {
  const a = (state.a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = (t ^ (t >>> 14)) >>> 0;
  return { value, state: { a } };
}

/** Float in [0, 1). Pure. */
export function nextFloat(state: RngState): { value: number; state: RngState } {
  const next = nextUint32(state);
  return { value: next.value / 4294967296, state: next.state };
}

/** Integer in [minInclusive, maxExclusive). Pure. Empty ranges return `minInclusive`. */
export function nextInt(
  state: RngState,
  minInclusive: number,
  maxExclusive: number,
): { value: number; state: RngState } {
  const span = Math.max(0, maxExclusive - minInclusive);
  const next = nextFloat(state);
  return { value: minInclusive + Math.floor(next.value * span), state: next.state };
}

/**
 * A thin, transient helper for code that draws a sequence of random values (e.g. map generation in
 * M2). It wraps a `RngState`, advancing it in place, and hands the advanced state back via
 * `getState()` so it can be written into `GameState`. **Never store an `Rng` instance in game state**
 * — only its plain `RngState` (PLAN §3 "state is plain data; behavior lives in classes").
 */
export class Rng {
  private state: RngState;

  constructor(state: RngState) {
    this.state = state;
  }

  static fromSeed(seed: string): Rng {
    return new Rng(seedRng(seed));
  }

  float(): number {
    const next = nextFloat(this.state);
    this.state = next.state;
    return next.value;
  }

  int(minInclusive: number, maxExclusive: number): number {
    const next = nextInt(this.state, minInclusive, maxExclusive);
    this.state = next.state;
    return next.value;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('Rng.pick called on an empty array.');
    }
    return items[this.int(0, items.length)] as T;
  }

  getState(): RngState {
    return this.state;
  }
}
