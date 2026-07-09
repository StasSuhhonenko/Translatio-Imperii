import { describe, it, expect } from 'vitest';
import { content } from '@historicism/content';
import { seedRng } from '../rng/rng';
import { generateMap } from './mapgen';
import { createGame } from '../core/newGame';

describe('map generation', () => {
  it('is deterministic for a given seed', () => {
    const a = generateMap(seedRng('map-A'), 12, 9);
    const b = generateMap(seedRng('map-A'), 12, 9);
    expect(a.map.tiles).toEqual(b.map.tiles);
  });

  it('differs across seeds', () => {
    const a = generateMap(seedRng('map-A'), 12, 9);
    const b = generateMap(seedRng('map-B'), 12, 9);
    expect(a.map.tiles).not.toEqual(b.map.tiles);
  });

  it('fills every tile with a valid terrain', () => {
    const { map } = generateMap(seedRng('valid'), 10, 8);
    const ids = new Set(content.terrain.map((t) => t.id));
    expect(map.tiles).toHaveLength(10 * 8);
    map.tiles.forEach((tile) => expect(ids.has(tile.terrainId)).toBe(true));
  });

  it('advances the RNG state so downstream draws differ from the seed', () => {
    const seeded = seedRng('advance');
    const { rngState } = generateMap(seeded, 6, 6);
    expect(rngState).not.toEqual(seeded);
  });

  it('createGame with a map size generates the map deterministically', () => {
    const setup = {
      seed: 'cg',
      players: [{ id: 'p1', civId: 'samo' }],
      map: { width: 8, height: 6 },
    };
    const g1 = createGame(setup);
    const g2 = createGame(setup);
    expect(g1.map.tiles).toHaveLength(48);
    expect(g1).toEqual(g2);
  });
});
