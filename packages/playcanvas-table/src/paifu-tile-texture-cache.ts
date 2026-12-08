import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import type { TileId } from '@paifu/game-protocol';
import { getTileFaceAssetBasename } from '@paifu/tiles';
import { createTileLabelTexture } from './create-tile-label-texture.js';

/** Matches `front.svg` pixel size in paifu-plus tile assets. */
const PAIFU_TILE_FRONT_WIDTH = 300;
const PAIFU_TILE_FRONT_HEIGHT = 400;

const TILE_FRONT_ASSET_NAME = 'front';

/**
 * Canvas rasterization (vs CSS-layered SVG in paifu-plus) pulls red ink toward dusty rose.
 * Nudge dominant-red face pixels back toward a clear mahjong red after the face layer is drawn.
 */
function correctWashedRedInkAfterRasterize(
  context: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  width: number,
  height: number,
): void {
  const imageData = context.getImageData(originX, originY, width, height);
  const pixels = imageData.data;
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index] ?? 0;
    const green = pixels[index + 1] ?? 0;
    const blue = pixels[index + 2] ?? 0;
    const alpha = pixels[index + 3] ?? 0;
    if (alpha < 140) {
      continue;
    }
    if (red < green + 35 || red < blue + 35 || red < 95) {
      continue;
    }
    pixels[index] = Math.min(255, Math.round(red * 1.06 + 18));
    pixels[index + 1] = Math.max(0, Math.round(green * 0.58));
    pixels[index + 2] = Math.max(0, Math.round(blue * 0.58));
  }
  context.putImageData(imageData, originX, originY);
}

function create2dCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const colorSpaceOptions = { colorSpace: 'srgb' as PredefinedColorSpace };
  return (canvas.getContext('2d', colorSpaceOptions) ??
    canvas.getContext('2d')) as CanvasRenderingContext2D | null;
}

/**
 * Extra height above the face so caramel/cream layers can stack with y-offsets (same footprint as
 * `front.svg`, masked to its rounded shape).
 */
export const HAND_TILE_SPRITE_TOP_LIP_PX = 38;

/** Darker than the ivory face; visible band uses 6 parts of the lip stack. */
const HAND_TILE_SPRITE_CREAM_TOP_COLOR = '#c9bba8';
/** Tile back / caramel edge; visible band uses 4 parts of the lip stack. */
const HAND_TILE_SPRITE_CARAMEL_BACK_COLOR = '#d4a82e';

export type PaifuTileTextureCache = {
  readonly ensureLoaded: (tileId: TileId, displayLabel: string) => Promise<Texture>;
  /** Face + painted top lip for screen UI (taller canvas). */
  readonly ensureHandSpriteLoaded: (tileId: TileId, displayLabel: string) => Promise<Texture>;
  /**
   * Synchronous lookup for a hand sprite that has already finished loading. Returns `undefined`
   * while the load is still in flight (or has not been requested yet) so hand UI updates never
   * need to `await` a texture before patching the scene.
   */
  readonly getLoadedHandSprite: (tileId: TileId) => Texture | undefined;
  /** Flat face (`front.svg` + suit); no hand-row caramel lip — for discard ponds on the felt. */
  readonly getLoadedTileFace: (tileId: TileId) => Texture | undefined;
  /** Face-up discard on the felt: face top in texture + caramel strip on texture bottom (seat side). */
  readonly ensureDiscardPondSpriteLoaded: (
    tileId: TileId,
    displayLabel: string,
  ) => Promise<Texture>;
  readonly getLoadedDiscardPondSprite: (tileId: TileId) => Texture | undefined;
  readonly destroy: () => void;
};

export function createPaifuTileTextureCache(
  graphicsDevice: GraphicsDevice,
  tileAssetBaseUrl: string,
): PaifuTileTextureCache {
  const cache = new Map<TileId, Promise<Texture>>();
  const handSpriteCache = new Map<TileId, Promise<Texture>>();
  /** Populated once a hand sprite's promise resolves, so later lookups can be synchronous. */
  const resolvedHandSprites = new Map<TileId, Texture>();
  const resolvedTileFaces = new Map<TileId, Texture>();
  const discardPondSpriteCache = new Map<TileId, Promise<Texture>>();
  const resolvedDiscardPondSprites = new Map<TileId, Texture>();
  const ownedTextures: Texture[] = [];

  const loadHtmlImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Failed to load tile image: ${url}`));
      image.src = url;
    });

  /**
   * Paints a solid fill clipped to the same silhouette as `front.svg` (shared border radius).
   */
  const drawFrontShapedLayer = (
    context: CanvasRenderingContext2D,
    frontImage: HTMLImageElement,
    scratchCanvas: HTMLCanvasElement,
    originX: number,
    originY: number,
    fillColor: string,
  ): void => {
    const scratchContext = scratchCanvas.getContext('2d');
    if (scratchContext === null) {
      return;
    }
    scratchContext.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
    scratchContext.fillStyle = fillColor;
    scratchContext.fillRect(0, 0, PAIFU_TILE_FRONT_WIDTH, PAIFU_TILE_FRONT_HEIGHT);
    scratchContext.globalCompositeOperation = 'destination-in';
    scratchContext.drawImage(frontImage, 0, 0, PAIFU_TILE_FRONT_WIDTH, PAIFU_TILE_FRONT_HEIGHT);
    scratchContext.globalCompositeOperation = 'source-over';
    context.drawImage(scratchCanvas, originX, originY);
  };

  const getHandSpriteLayerOffsets = (): {
    readonly caramelBackY: number;
    readonly creamTopY: number;
    readonly frontY: number;
  } => {
    const caramelBackY = 0;
    const creamTopY = Math.round(HAND_TILE_SPRITE_TOP_LIP_PX * 0.4);
    const frontY = HAND_TILE_SPRITE_TOP_LIP_PX;
    return { caramelBackY, creamTopY, frontY };
  };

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
    const context = create2dCanvasContext(canvas);
    if (context === null) {
      throw new Error('2d canvas context is required for composed tile textures');
    }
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

  const composeHandTileSpriteTexture = async (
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

    const layerOffsets = getHandSpriteLayerOffsets();
    const spriteHeight = layerOffsets.frontY + PAIFU_TILE_FRONT_HEIGHT;
    const canvas = document.createElement('canvas');
    canvas.width = PAIFU_TILE_FRONT_WIDTH;
    canvas.height = spriteHeight;
    const context = create2dCanvasContext(canvas);
    if (context === null) {
      throw new Error('2d canvas context is required for composed tile textures');
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    const shapeScratchCanvas = document.createElement('canvas');
    shapeScratchCanvas.width = PAIFU_TILE_FRONT_WIDTH;
    shapeScratchCanvas.height = PAIFU_TILE_FRONT_HEIGHT;

    drawFrontShapedLayer(
      context,
      frontImage,
      shapeScratchCanvas,
      0,
      layerOffsets.caramelBackY,
      HAND_TILE_SPRITE_CARAMEL_BACK_COLOR,
    );
    drawFrontShapedLayer(
      context,
      frontImage,
      shapeScratchCanvas,
      0,
      layerOffsets.creamTopY,
      HAND_TILE_SPRITE_CREAM_TOP_COLOR,
    );
    context.drawImage(
      frontImage,
      0,
      layerOffsets.frontY,
      PAIFU_TILE_FRONT_WIDTH,
      PAIFU_TILE_FRONT_HEIGHT,
    );
    if (faceImage !== undefined) {
      context.drawImage(
        faceImage,
        0,
        layerOffsets.frontY,
        PAIFU_TILE_FRONT_WIDTH,
        PAIFU_TILE_FRONT_HEIGHT,
      );
      correctWashedRedInkAfterRasterize(
        context,
        0,
        layerOffsets.frontY,
        PAIFU_TILE_FRONT_WIDTH,
        PAIFU_TILE_FRONT_HEIGHT,
      );
    } else {
      context.fillStyle = '#1a1a22';
      context.font = '600 32px system-ui, "Segoe UI", sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(
        displayLabel,
        PAIFU_TILE_FRONT_WIDTH / 2,
        layerOffsets.frontY + PAIFU_TILE_FRONT_HEIGHT / 2,
      );
    }

    const texture = new Texture(graphicsDevice, {
      width: PAIFU_TILE_FRONT_WIDTH,
      height: spriteHeight,
      format: PIXELFORMAT_RGBA8,
      mipmaps: false,
    });
    texture.setSource(canvas);
    ownedTextures.push(texture);
    return texture;
  };

  const composeDiscardPondTileTexture = async (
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

    const bottomLipPx = HAND_TILE_SPRITE_TOP_LIP_PX;
    const spriteHeight = PAIFU_TILE_FRONT_HEIGHT + bottomLipPx;
    const lipLayerOriginY = bottomLipPx;
    const creamBandOriginY = lipLayerOriginY + Math.round(bottomLipPx * 0.4);

    const canvas = document.createElement('canvas');
    canvas.width = PAIFU_TILE_FRONT_WIDTH;
    canvas.height = spriteHeight;
    const context = create2dCanvasContext(canvas);
    if (context === null) {
      throw new Error('2d canvas context is required for composed tile textures');
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    const shapeScratchCanvas = document.createElement('canvas');
    shapeScratchCanvas.width = PAIFU_TILE_FRONT_WIDTH;
    shapeScratchCanvas.height = PAIFU_TILE_FRONT_HEIGHT;

    drawFrontShapedLayer(
      context,
      frontImage,
      shapeScratchCanvas,
      0,
      lipLayerOriginY,
      HAND_TILE_SPRITE_CARAMEL_BACK_COLOR,
    );
    drawFrontShapedLayer(
      context,
      frontImage,
      shapeScratchCanvas,
      0,
      creamBandOriginY,
      HAND_TILE_SPRITE_CREAM_TOP_COLOR,
    );

    context.drawImage(frontImage, 0, 0, PAIFU_TILE_FRONT_WIDTH, PAIFU_TILE_FRONT_HEIGHT);
    if (faceImage !== undefined) {
      context.drawImage(faceImage, 0, 0, PAIFU_TILE_FRONT_WIDTH, PAIFU_TILE_FRONT_HEIGHT);
      correctWashedRedInkAfterRasterize(
        context,
        0,
        0,
        PAIFU_TILE_FRONT_WIDTH,
        PAIFU_TILE_FRONT_HEIGHT,
      );
    } else {
      context.fillStyle = '#1a1a22';
      context.font = '600 32px system-ui, "Segoe UI", sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(displayLabel, PAIFU_TILE_FRONT_WIDTH / 2, PAIFU_TILE_FRONT_HEIGHT / 2);
    }

    const texture = new Texture(graphicsDevice, {
      width: PAIFU_TILE_FRONT_WIDTH,
      height: spriteHeight,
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
      const pending = composePaifuTileTexture(tileId, displayLabel)
        .then((texture) => {
          resolvedTileFaces.set(tileId, texture);
          return texture;
        })
        .catch((loadError) => {
          cache.delete(tileId);
          console.warn('Paifu tile SVG load failed; using text fallback.', {
            tileId,
            tileAssetBaseUrl,
            loadError,
          });
          const fallbackTexture = createTileLabelTexture(graphicsDevice, displayLabel);
          ownedTextures.push(fallbackTexture);
          resolvedTileFaces.set(tileId, fallbackTexture);
          return fallbackTexture;
        });
      cache.set(tileId, pending);
      return pending;
    },
    ensureHandSpriteLoaded: (tileId, displayLabel) => {
      const cached = handSpriteCache.get(tileId);
      if (cached !== undefined) {
        return cached;
      }
      const pending = composeHandTileSpriteTexture(tileId, displayLabel)
        .then((texture) => {
          resolvedHandSprites.set(tileId, texture);
          return texture;
        })
        .catch((loadError) => {
          handSpriteCache.delete(tileId);
          console.warn('Paifu hand tile sprite load failed; using text fallback.', {
            tileId,
            tileAssetBaseUrl,
            loadError,
          });
          const fallbackTexture = createTileLabelTexture(graphicsDevice, displayLabel);
          ownedTextures.push(fallbackTexture);
          resolvedHandSprites.set(tileId, fallbackTexture);
          return fallbackTexture;
        });
      handSpriteCache.set(tileId, pending);
      return pending;
    },
    getLoadedHandSprite: (tileId) => resolvedHandSprites.get(tileId),
    getLoadedTileFace: (tileId) => resolvedTileFaces.get(tileId),
    ensureDiscardPondSpriteLoaded: (tileId, displayLabel) => {
      const cached = discardPondSpriteCache.get(tileId);
      if (cached !== undefined) {
        return cached;
      }
      const pending = composeDiscardPondTileTexture(tileId, displayLabel)
        .then((texture) => {
          resolvedDiscardPondSprites.set(tileId, texture);
          return texture;
        })
        .catch((loadError) => {
          discardPondSpriteCache.delete(tileId);
          console.warn('Paifu discard pond sprite load failed; using text fallback.', {
            tileId,
            tileAssetBaseUrl,
            loadError,
          });
          const fallbackTexture = createTileLabelTexture(graphicsDevice, displayLabel);
          ownedTextures.push(fallbackTexture);
          resolvedDiscardPondSprites.set(tileId, fallbackTexture);
          return fallbackTexture;
        });
      discardPondSpriteCache.set(tileId, pending);
      return pending;
    },
    getLoadedDiscardPondSprite: (tileId) => resolvedDiscardPondSprites.get(tileId),
    destroy: () => {
      for (const texture of ownedTextures) {
        texture.destroy();
      }
      ownedTextures.length = 0;
      cache.clear();
      handSpriteCache.clear();
      resolvedHandSprites.clear();
      resolvedTileFaces.clear();
      discardPondSpriteCache.clear();
      resolvedDiscardPondSprites.clear();
    },
  };
}
