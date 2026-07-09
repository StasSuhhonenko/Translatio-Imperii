import type { TerrainDef } from './schemas/terrain';

/**
 * The skeleton's terrain set (M2). Six types spanning the elevation/moisture space so the generator
 * always finds a match: ocean (low), a moisture-split mid band (plains → grassland → forest), then
 * hills and mountains at altitude. Bands are half-open `[min, max)`; the generator clamps noise to
 * `< 1`, so the top bands' `max: 1` is reachable in practice.
 */
export const terrain: readonly TerrainDef[] = [
  { id: 'ocean', name: 'Ocean', color: 0x2b5c86, elevation: { min: 0, max: 0.4 } },
  {
    id: 'plains',
    name: 'Plains',
    color: 0xb7b169,
    elevation: { min: 0.4, max: 0.62 },
    moisture: { min: 0, max: 0.4 },
  },
  {
    id: 'grassland',
    name: 'Grassland',
    color: 0x5f9a43,
    elevation: { min: 0.4, max: 0.62 },
    moisture: { min: 0.4, max: 0.7 },
  },
  {
    id: 'forest',
    name: 'Forest',
    color: 0x2f6b3a,
    elevation: { min: 0.4, max: 0.62 },
    moisture: { min: 0.7, max: 1 },
  },
  { id: 'hills', name: 'Hills', color: 0x977f4d, elevation: { min: 0.62, max: 0.8 } },
  { id: 'mountains', name: 'Mountains', color: 0x736f77, elevation: { min: 0.8, max: 1 } },
];
