# @historicism/web

The Next.js (App Router) game client — the **only** place React, the DOM, and the PixiJS renderer live.
It consumes the pure `@historicism/engine` and reads data from `@historicism/content`.

```
src/store/      Zustand store bridging engine snapshots <-> React; owns `localPlayerId` (PLAN §3.3)
src/ui/map/     PixiJS canvas host, pan/zoom, math-based tile picking   (M2)
src/ui/hud/     Top bar, era indicator, resources                        (M2+)
src/ui/panels/  City / unit / tech panels                               (M3)
src/ui/succession/  Era-transition / successor-choice modal             (M5)
src/app/        Next.js routes: landing (/) + /play
```

All React UI is DOM overlaid on the canvas — never built inside Pixi (PLAN §6). The engine is transpiled
from source via `transpilePackages` (see `next.config.ts`).

## Scripts

```bash
npm run dev   -w @historicism/web   # dev server (http://localhost:3000)
npm run build -w @historicism/web   # production build
```
