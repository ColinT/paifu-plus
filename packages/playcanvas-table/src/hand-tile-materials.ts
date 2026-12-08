import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial } from 'playcanvas';

/** Standard mahjong tile back (yellow/caramel). */
export const HAND_TILE_BACK_COLOR = new Color(0.93, 0.78, 0.38);

/** Face ivory / `front.svg` cream family. */
export const HAND_TILE_TOP_CREAM_COLOR = new Color(0.97, 0.95, 0.9);

/** Non-discardable hand tile grey overlay. */
export const HAND_TILE_FACE_DISABLED_TINT = new Color(0.58, 0.6, 0.64);

function applyUnlitHandMaterial(material: StandardMaterial): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = 1;
  material.cull = CULLFACE_NONE;
}

/**
 * Unlit textured quads on the green felt (discard ponds, compass). Full white emissive blows out;
 * tonemapping dulls saturation — scale emissive only, leave tonemap off.
 */
export const TABLE_FELT_SURFACE_EMISSIVE_GAIN = 0.72;

function applyUnlitFeltSurfaceMaterial(material: StandardMaterial): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = 1;
  material.cull = CULLFACE_NONE;
}

function applyAlphaFromEmissiveTexture(
  material: StandardMaterial,
  faceTexture: import('playcanvas').Texture,
): void {
  material.blendType = BLEND_NORMAL;
  material.opacityMap = faceTexture;
  material.opacityMapChannel = 'a';
}

function getTableFeltEmissiveTint(isFullColor: boolean): Color {
  const gain = TABLE_FELT_SURFACE_EMISSIVE_GAIN;
  if (isFullColor) {
    return new Color(gain, gain, gain);
  }
  return new Color(
    HAND_TILE_FACE_DISABLED_TINT.r * gain,
    HAND_TILE_FACE_DISABLED_TINT.g * gain,
    HAND_TILE_FACE_DISABLED_TINT.b * gain,
  );
}

export function createHandTileSolidColorMaterial(color: Color): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
  return material;
}

export function createHandTileBackMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(HAND_TILE_BACK_COLOR);
}

export function createHandTileTopCreamMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(HAND_TILE_TOP_CREAM_COLOR);
}

export function createTableFeltFaceMaterial(
  faceTexture: import('playcanvas').Texture,
  isFullColor: boolean,
): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitFeltSurfaceMaterial(material);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getTableFeltEmissiveTint(isFullColor);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function createHandTileFaceMaterial(
  faceTexture: import('playcanvas').Texture,
  isDiscardable: boolean,
): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  if (isDiscardable) {
    material.diffuse = new Color(1, 1, 1);
    material.emissive = new Color(1, 1, 1);
  } else {
    material.diffuse = HAND_TILE_FACE_DISABLED_TINT.clone();
    material.emissive = HAND_TILE_FACE_DISABLED_TINT.clone();
  }
  material.update();
  return material;
}

export function createHandStripBackdropMaterial(color: Color): StandardMaterial {
  return createHandTileSolidColorMaterial(color);
}
