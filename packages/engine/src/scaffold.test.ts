import { describe, it, expect } from 'vitest';
import { content } from '@historicism/content';
import { ENGINE_VERSION } from './index';

/**
 * M0 wiring smoke test. This compiles and runs only if the workspace graph is sound:
 * the engine resolves `@historicism/content` (proving the engine → content dependency
 * direction), and the content registry passes its load-time Zod validation without throwing.
 */
describe('M0 scaffold wiring', () => {
  it('loads and validates the content registry', () => {
    expect(typeof content).toBe('object');
    expect(content.terrain.length).toBeGreaterThan(0); // terrain authored in M2
    expect(content.units.length).toBeGreaterThan(0); // units authored in M3
    expect(content.techs.length).toBeGreaterThan(0); // techs authored in M3
    expect(content.spheres.length).toBeGreaterThan(0); // minimal Slavic sphere in M3
    expect(content.eras.length).toBeGreaterThan(0); // era table in M4
  });

  it('exposes the engine surface', () => {
    expect(ENGINE_VERSION).toBe(4);
  });
});
