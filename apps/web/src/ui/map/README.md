# ui/map

The PixiJS v8 canvas host (M2). One `Pixi.Application` per mount, created in an effect and fully
destroyed on cleanup so React StrictMode's dev double-mount can't leak a WebGL context. Pan/zoom/culling
via `pixi-viewport`. **Tile picking is math-based** (pointer → viewport transform → `hex.ts`
pixel-to-axial), not Pixi hit-testing. Textures come from a `TileArtProvider`; the skeleton ships a
`PlaceholderArtProvider` that generates them from `Graphics` at startup (PLAN §6).
