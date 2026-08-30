import { Graphics, type Application, type Texture } from 'pixi.js';
import type { UnitTypeId } from '@historicism/content';

/**
 * Placeholder unit/city art (PLAN §6, same pattern as `TileArtProvider`). Each unit type gets one white
 * shape texture generated from Pixi `Graphics` at startup — a distinct silhouette per role — and sprites
 * are tinted per owner at draw time. Real 2D art later is a spritesheet-backed provider, zero renderer
 * changes. City markers share the same idea.
 *
 * White fills matter: `sprite.tint` multiplies, so a white source tints to any owner colour cleanly.
 */
export class UnitArtProvider {
  private readonly unitTextures = new Map<UnitTypeId, Texture>();
  private cityTex: Texture | null = null;

  constructor(app: Application, unitTypeIds: readonly UnitTypeId[], hexSize: number) {
    const r = hexSize * 0.42;
    unitTypeIds.forEach((typeId) => {
      const g = this.shapeFor(typeId, r);
      this.unitTextures.set(typeId, app.renderer.generateTexture({ target: g, resolution: 2 }));
      g.destroy();
    });

    const city = new Graphics()
      .roundRect(-r, -r, r * 2, r * 2, r * 0.4)
      .fill(0xffffff)
      .stroke({ width: r * 0.28, color: 0x1a1d23, alpha: 0.9 });
    this.cityTex = app.renderer.generateTexture({ target: city, resolution: 2 });
    city.destroy();
  }

  /** A distinct silhouette per role: settler ▽ circle, warrior △, scout ◇. */
  private shapeFor(typeId: UnitTypeId, r: number): Graphics {
    const g = new Graphics();
    if (typeId === 'warrior') {
      g.poly([0, -r, r, r, -r, r]);
    } else if (typeId === 'scout') {
      g.poly([0, -r, r, 0, 0, r, -r, 0]);
    } else {
      g.circle(0, 0, r);
    }
    return g.fill(0xffffff).stroke({ width: r * 0.28, color: 0x1a1d23, alpha: 0.9 });
  }

  textureForUnit(typeId: UnitTypeId): Texture {
    // Unknown types fall back to a circle-less blank; the caller only asks for known types.
    return this.unitTextures.get(typeId) ?? this.cityTexture();
  }

  cityTexture(): Texture {
    if (this.cityTex === null) {
      throw new Error('UnitArtProvider: city texture not initialised.');
    }
    return this.cityTex;
  }

  destroy(): void {
    this.unitTextures.forEach((texture) => texture.destroy(true));
    this.unitTextures.clear();
    this.cityTex?.destroy(true);
    this.cityTex = null;
  }
}

/** A small, fixed owner palette — the local player reads as gold, rivals as warm/cool accents. */
const OWNER_PALETTE = [0xf4d35e, 0xe4572e, 0x4f9dff, 0x59d98e, 0xb388ff];

export function ownerColor(ownerIndex: number): number {
  return OWNER_PALETTE[ownerIndex % OWNER_PALETTE.length]!;
}
