import {
  ADDRESS_CLAMP_TO_EDGE,
  FILTER_LINEAR,
  FILTER_LINEAR_MIPMAP_LINEAR,
  type GraphicsDevice,
  type Texture,
} from 'playcanvas';

const TILE_FACE_TEXTURE_MAX_ANISOTROPY = 8;

/**
 * Discards draw tile faces very small on screen; without mipmaps the default sampler minifies
 * to a blocky nearest-like look. Linear + mip chain keeps SVG edges smooth.
 */
export function applyTileFaceTextureSampling(
  texture: Texture,
  graphicsDevice: GraphicsDevice,
): void {
  texture.addressU = ADDRESS_CLAMP_TO_EDGE;
  texture.addressV = ADDRESS_CLAMP_TO_EDGE;
  texture.magFilter = FILTER_LINEAR;
  texture.minFilter = FILTER_LINEAR_MIPMAP_LINEAR;
  const deviceMaxAnisotropy = graphicsDevice.maxAnisotropy;
  texture.anisotropy = Math.min(
    TILE_FACE_TEXTURE_MAX_ANISOTROPY,
    deviceMaxAnisotropy > 0 ? deviceMaxAnisotropy : 1,
  );
}
