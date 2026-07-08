// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

/**
 * The one architectural law (IMPLEMENTATION_PLAN.md §2): `packages/engine` never
 * depends on React, the DOM, Next.js, or anything in `apps/`, and the engine is a
 * "sealed clock" — no `Math.random`, no `Date`, no I/O (§3 invariant 6).
 *
 * These rules are the lint half of that enforcement (the other half is dependency
 * hygiene in each package.json). They must fail CI, not merely warn.
 */
const engineIsolation = {
  name: 'engine/isolation',
  files: ['packages/engine/**/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['react', 'react/*', 'react-dom', 'react-dom/*'],
            message: 'Engine is pure TypeScript — it must never import React (PLAN §2).',
          },
          {
            group: ['next', 'next/*'],
            message: 'Engine is pure TypeScript — it must never import Next.js (PLAN §2).',
          },
          {
            group: ['zustand', 'zustand/*'],
            message: 'Engine is pure TypeScript — no UI state libraries (PLAN §2).',
          },
          {
            group: ['pixi.js', 'pixi.js/*', 'pixi-viewport', '@pixi/*'],
            message: 'Engine is pure TypeScript — no renderer (PLAN §2, §6).',
          },
          {
            group: ['@historicism/web', '@historicism/web/*'],
            message: 'Dependency direction is apps/* → engine → content, never the reverse.',
          },
        ],
      },
    ],
    'no-restricted-syntax': [
      'error',
      {
        selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
        message:
          'Math.random is banned in the engine — use the seeded RNG in GameState (PLAN §3.6).',
      },
      {
        selector: "NewExpression[callee.name='Date']",
        message: 'Date is banned in the engine — the engine is a sealed clock (PLAN §3.6).',
      },
      {
        selector: "CallExpression[callee.object.name='Date']",
        message: 'Date.* is banned in the engine — the engine is a sealed clock (PLAN §3.6).',
      },
      {
        selector: "MemberExpression[object.name='performance']",
        message:
          'performance timing is banned in the engine — the engine is a sealed clock (PLAN §3.6).',
      },
    ],
    'no-restricted-globals': [
      'error',
      { name: 'window', message: 'Engine is pure — no DOM globals (PLAN §2).' },
      { name: 'document', message: 'Engine is pure — no DOM globals (PLAN §2).' },
      { name: 'localStorage', message: 'Engine is pure — no I/O (PLAN §3.6).' },
      { name: 'sessionStorage', message: 'Engine is pure — no I/O (PLAN §3.6).' },
      { name: 'fetch', message: 'Engine is pure — no I/O (PLAN §3.6).' },
      { name: 'XMLHttpRequest', message: 'Engine is pure — no I/O (PLAN §3.6).' },
    ],
  },
};

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/build/**',
      '**/out/**',
      '**/coverage/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    name: 'project/base',
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  engineIsolation,
  prettier,
);
