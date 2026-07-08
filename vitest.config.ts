import { defineConfig } from 'vitest/config';

/**
 * Engine and content tests run in a Node environment — the engine is a pure,
 * deterministic state machine with no DOM. UI smoke tests (React Testing Library)
 * arrive with later milestones and will get their own jsdom project config.
 */
export default defineConfig({
  test: {
    include: ['packages/**/src/**/*.test.ts'],
    environment: 'node',
  },
});
