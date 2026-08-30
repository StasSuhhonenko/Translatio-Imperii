import type { TerrainDef } from './schemas/terrain';

/**
 * The skeleton's terrain set (M2/M3). Six types spanning the elevation/moisture space so the generator
 * always finds a match: ocean (low), a moisture-split mid band (plains → grassland → forest), then
 * hills and mountains at altitude. Bands are half-open `[min, max)`; the generator clamps noise to
 * `< 1`, so the top bands' `max: 1` is reachable in practice.
 *
 * M3 adds `yields` (what a city gets from working the tile), `passable`, and `movementCost`. Ocean and
 * mountains are impassable to land units; grassland/plains feed growth, hills/forest feed production.
 */
export const terrain: readonly TerrainDef[] = [
  {
    id: 'ocean',
    name: 'Ocean',
    color: 0x2b5c86,
    elevation: { min: 0, max: 0.4 },
    yields: { food: 1, production: 0, science: 0 },
    passable: false,
    movementCost: 1,
  },
  {
    id: 'plains',
    name: 'Plains',
    color: 0xb7b169,
    elevation: { min: 0.4, max: 0.62 },
    moisture: { min: 0, max: 0.4 },
    yields: { food: 1, production: 1, science: 0 },
    passable: true,
    movementCost: 1,
  },
  {
    id: 'grassland',
    name: 'Grassland',
    color: 0x5f9a43,
    elevation: { min: 0.4, max: 0.62 },
    moisture: { min: 0.4, max: 0.7 },
    yields: { food: 2, production: 0, science: 0 },
    passable: true,
    movementCost: 1,
  },
  {
    id: 'forest',
    name: 'Forest',
    color: 0x2f6b3a,
    elevation: { min: 0.4, max: 0.62 },
    moisture: { min: 0.7, max: 1 },
    yields: { food: 1, production: 1, science: 0 },
    passable: true,
    movementCost: 2,
  },
  {
    id: 'hills',
    name: 'Hills',
    color: 0x977f4d,
    elevation: { min: 0.62, max: 0.8 },
    yields: { food: 0, production: 2, science: 0 },
    passable: true,
    movementCost: 2,
  },
  {
    id: 'mountains',
    name: 'Mountains',
    color: 0x736f77,
    elevation: { min: 0.8, max: 1 },
    yields: { food: 0, production: 0, science: 0 },
    passable: false,
    movementCost: 1,
  },
];
