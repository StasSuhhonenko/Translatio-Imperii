# Translatio Imperii

> Repo codename: **Historicism**. Player-facing title: **Translatio Imperii**.

A browser-based 4X strategy game in the spirit of Civilization, whose defining feature is a
**historically grounded civ-switching mechanic**: at each era transition the player adopts a
successor civilization constrained by a cultural-sphere succession graph.

See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) for the authoritative build plan and
[docs/design/civ-switching.md](docs/design/civ-switching.md) for the flagship mechanic's design.

## Layout

npm workspaces monorepo:

```
apps/web/          Next.js game client (React, PixiJS renderer — the only place UI/DOM lives)
packages/engine/   Pure, deterministic TypeScript game engine (no React, no DOM, no I/O)
packages/content/  Data-only game definitions (terrain, units, techs, cultural spheres), Zod-validated
scripts/           Content-integrity validation run in CI/prebuild
docs/              Plan + design docs
```

**The one architectural law:** `packages/engine` never depends on React, the DOM, Next.js, or
anything in `apps/`. Dependency direction is strictly `apps/* → packages/engine → packages/content`.
It is enforced by package boundaries and by ESLint (`eslint.config.mjs`).

## Getting started

```bash
npm install
npm run build     # typecheck engine + content, then build the web app
npm test          # engine/content unit tests (Vitest)
npm run lint      # ESLint, incl. engine-isolation rules
```

Run the dev server:

```bash
npm run dev -w @historicism/web
```

## Status

Under active construction, milestone by milestone (see the plan's §7). Currently: **M0 — Scaffold**.
