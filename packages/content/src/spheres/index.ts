import type { SphereDef } from '../schemas/civ';
import { slavic } from './slavic';

/**
 * Cultural spheres. One file per sphere (slavic.ts, germanic.ts, …), aggregated here. M3 ships the
 * minimal Slavic set; the full Slavic era table plus one more sphere are authored in M6.
 */
export const spheres: readonly SphereDef[] = [slavic];
