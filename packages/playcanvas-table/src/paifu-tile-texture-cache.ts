import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import { getTileFaceAssetBasename } from '@paifu/tiles';
import { createTileLabelTexture } from './create-tile-label-texture.js';

/** Matches `front.svg` pixel size in paifu-plus tile assets. */
const PAIFU_TILE_FRONT_WIDTH = 300;
const PAIFU_TILE_FRONT_HEIGHT = 400;

const TILE_FRONT_ASSET_NAME = 'front';

export type PaifuTileTextureCache = {
  readonly ensureLoaded: (tileId: TileId, displayLabel: string) => Promise<Texture>;
  readonly destroy: () => void;
};

export function createPaifuTileTextureCache(
  graphicsDevice: GraphicsDevice,
  tileAssetBaseUrl: string,
): PaifuTileTextureCache {
  const cache = new Map<TileId, Promise<Texture>>();
  const ownedTextures: Texture[] = [];

  const loadHtmlImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Failed to load tile image: ${url}`));
      image.src = url;
    });

  const composePaifuTileTexture = async (
    tileId: TileId,
    displayLabel: string,
  ): Promise<Texture> => {
    const normalizedBaseUrl = tileAssetBaseUrl.replace(/\/$/, '');
    const faceBasename = getTileFaceAssetBasename(tileId);
    const frontUrl = `${normalizedBaseUrl}/${TILE_FRONT_ASSET_NAME}.svg`;
    const faceUrl = `${normalizedBaseUrl}/${faceBasename}.svg`;

    const frontImage = await loadHtmlImage(frontUrl);
    let faceImage: HTMLImageElement | undefined;
    try {
      faceImage = await loadHtmlImage(faceUrl);
    } catch {
      faceImage = undefined;
    }

    const canvas = document.createElement('canvas');
    canvas.width = PAIFU_TILE_FRONT_WIDTH;
    canvas.height = PAIFU_TILE_FRONT_HEIGHT;
    const context = canvas.getContext('2d');
    if (context === null) {
      throw new Error('2d canvas context is required for composed tile textures');
    }
    context.translate(0, PAIFU_TILE_FRONT_HEIGHT);
    context.scale(1, -1);
    context.drawImage(frontImage, 0, 0, PAIFU_TILE_FRONT_WIDTH, PAIFU_TILE_FRONT_HEIGHT);
    if (faceImage !== undefined) {
      context.drawImage(faceImage, 0, 0, PAIFU_TILE_FRONT_WIDTH, PAIFU_TILE_FRONT_HEIGHT);
    } else {
      context.fillStyle = '#1a1a22';
      context.font = '600 32px system-ui, "Segoe UI", sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(displayLabel, PAIFU_TILE_FRONT_WIDTH / 2, PAIFU_TILE_FRONT_HEIGHT / 2);
    }

    const texture = new Texture(graphicsDevice, {
      width: PAIFU_TILE_FRONT_WIDTH,
      height: PAIFU_TILE_FRONT_HEIGHT,
      format: PIXELFORMAT_RGBA8,
      mipmaps: false,
    });
    texture.setSource(canvas);
    ownedTextures.push(texture);
    return texture;
  };

  return {
    ensureLoaded: (tileId, displayLabel) => {
      const cached = cache.get(tileId);
      if (cached !== undefined) {
        return cached;
      }
      const pending = composePaifuTileTexture(tileId, displayLabel).catch((loadError) => {
        cache.delete(tileId);
        console.warn('Paifu tile SVG load failed; using text fallback.', {
          tileId,
          tileAssetBaseUrl,
          loadError,
        });
        const fallbackTexture = createTileLabelTexture(graphicsDevice, displayLabel);
        ownedTextures.push(fallbackTexture);
        return fallbackTexture;
      });
      cache.set(tileId, pending);
      return pending;
    },
    destroy: () => {
      for (const texture of ownedTextures) {
        texture.destroy();
      }
      ownedTextures.length = 0;
      cache.clear();
    },
  };
}
