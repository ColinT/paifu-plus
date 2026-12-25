import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import { setTileFaceTextureSampling } from '../set-tile-face-texture-sampling.js';

export function createSolidColorTexture(
  graphicsDevice: GraphicsDevice,
  colorHex: string,
  widthPx: number,
  heightPx: number,
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for solid color textures');
  }
  context.fillStyle = colorHex;
  context.fillRect(0, 0, widthPx, heightPx);
  const texture = new Texture(graphicsDevice, {
    width: widthPx,
    height: heightPx,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  setTileFaceTextureSampling(texture, graphicsDevice);
  return texture;
}
