import { content } from '@historicism/content';
import type { TerrainDef, TerrainId } from '@historicism/content';
import { nextUint32, type RngState } from '../rng/rng';
import type { MapState, TileState } from '../core/state';
import { offsetToAxial, range } from './hex';

/**
 * Deterministic map generation (M2).
 *
 * Coherent terrain from two independent value-noise fields — elevation and moisture — classified into
 * `content.terrain` by each terrain's declared bands (so terrain is pure data). Determinism comes from
 * seeding the noise with two draws off the `GameState` RNG and threading the advanced RNG back out;
 * same setup ⇒ identical map (PLAN §3). A radial falloff pushes the map's edges underwater so land
 * reads as a landmass rather than noise to the border.
 */
export interface GeneratedMap {
  readonly map: MapState;
  readonly rngState: RngState;
}

const BASE_FREQUENCY = 0.11;
const OCTAVES: readonly number[] = [0, 1, 2];

export function generateMap(rngState: RngState, width: number, height: number): GeneratedMap {
  const terrains = content.terrain;
  if (terrains.length === 0) {
    throw new Error('generateMap: no terrain content is defined.');
  }

  const elev = nextUint32(rngState);
  const moist = nextUint32(elev.state);
  const elevationSeed = elev.value;
  const moistureSeed = moist.value;

  const centerCol = (width - 1) / 2;
  const centerRow = (height - 1) / 2;

  const tiles: TileState[] = range(0, height - 1).flatMap((row) =>
    range(0, width - 1).map((col): TileState => {
      const elevation = shapedElevation(col, row, elevationSeed, {
        width,
        height,
        centerCol,
        centerRow,
      });
      const moisture = clampUnit(fbm(col, row, moistureSeed));
      return {
        position: offsetToAxial({ col, row }),
        terrainId: classify(terrains, elevation, moisture),
      };
    }),
  );

  return { map: { width, height, tiles }, rngState: moist.state };
}

/** Pick the first terrain whose bands contain (elevation, moisture); fall back to the last. */
function classify(terrains: readonly TerrainDef[], elevation: number, moisture: number): TerrainId {
  const match = terrains.find(
    (t) =>
      elevation >= t.elevation.min &&
      elevation < t.elevation.max &&
      (t.moisture === undefined || (moisture >= t.moisture.min && moisture < t.moisture.max)),
  );
  return (match ?? terrains[terrains.length - 1]!).id;
}

/** Elevation with a radial falloff toward the map edges, clamped to [0, 1). */
function shapedElevation(
  col: number,
  row: number,
  seed: number,
  bounds: { width: number; height: number; centerCol: number; centerRow: number },
): number {
  const base = fbm(col, row, seed);
  const dx = (col - bounds.centerCol) / (bounds.width / 2);
  const dy = (row - bounds.centerRow) / (bounds.height / 2);
  const distance = Math.sqrt(dx * dx + dy * dy);
  const falloff = Math.max(0, distance - 0.6) * 0.8;
  return clampUnit(base - falloff);
}

/** Fractal (multi-octave) value noise, normalized to [0, 1). */
function fbm(x: number, y: number, seed: number): number {
  const acc = OCTAVES.reduce(
    (state, octave) => {
      const frequency = BASE_FREQUENCY * 2 ** octave;
      const amplitude = 0.5 ** (octave + 1);
      const sample = valueNoise(x * frequency, y * frequency, seed + octave * 1013);
      return { value: state.value + amplitude * sample, norm: state.norm + amplitude };
    },
    { value: 0, norm: 0 },
  );
  return acc.value / acc.norm;
}

/** Bilinearly-interpolated value noise on the integer lattice. Output in [0, 1). */
function valueNoise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const xf = smoothstep(x - x0);
  const yf = smoothstep(y - y0);

  const top = lerp(hashToUnit(x0, y0, seed), hashToUnit(x0 + 1, y0, seed), xf);
  const bottom = lerp(hashToUnit(x0, y0 + 1, seed), hashToUnit(x0 + 1, y0 + 1, seed), xf);
  return lerp(top, bottom, yf);
}

/** Deterministic integer hash → [0, 1). */
function hashToUnit(x: number, y: number, seed: number): number {
  let h = (seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clampUnit(value: number): number {
  return Math.min(0.999999, Math.max(0, value));
}
