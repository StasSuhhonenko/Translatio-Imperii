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
    expect(content.units).toEqual([]);
    expect(content.techs).toEqual([]);
    expect(content.spheres).toEqual([]);
  });

  it('exposes the engine surface', () => {
    expect(ENGINE_VERSION).toBe(1);
  });
});
