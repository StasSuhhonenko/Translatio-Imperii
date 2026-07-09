import { Graphics, type Application, type Texture } from 'pixi.js';
import type { TerrainDef, TerrainId } from '@historicism/content';
import { hexPolygon } from './mapView';

/**
 * The renderer never chooses pixels itself — it asks a provider for a terrain's texture (PLAN §6).
 * Swapping in real 2D art later is a new provider (spritesheet-backed), with zero renderer changes.
 */
export interface TileArtProvider {
  textureFor(terrainId: TerrainId): Texture;
}

/**
 * The skeleton provider: generates one flat-colored hex texture per terrain from Pixi `Graphics` at
 * startup — no image files. Textures are shared by all tile sprites so Pixi batches the draw calls.
 */
export class PlaceholderArtProvider implements TileArtProvider {
  private readonly textures = new Map<TerrainId, Texture>();

  constructor(app: Application, terrains: readonly TerrainDef[], hexSize: number) {
    terrains.forEach((terrain) => {
      const graphics = new Graphics()
        .poly(hexPolygon(hexSize))
        .fill(terrain.color)
        .stroke({ width: 1, color: 0x000000, alpha: 0.18 });
      this.textures.set(
        terrain.id,
        app.renderer.generateTexture({ target: graphics, resolution: 2 }),
      );
      graphics.destroy();
    });
  }

  textureFor(terrainId: TerrainId): Texture {
    const texture = this.textures.get(terrainId);
    if (!texture) {
      throw new Error(`PlaceholderArtProvider: no texture for terrain "${terrainId}".`);
    }
    return texture;
  }

  destroy(): void {
    this.textures.forEach((texture) => texture.destroy(true));
    this.textures.clear();
  }
}
