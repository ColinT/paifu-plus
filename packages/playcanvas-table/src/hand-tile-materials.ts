import { Color, CULLFACE_BACK, CULLFACE_NONE, StandardMaterial } from 'playcanvas';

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

export function createHandTileFaceMaterial(
  faceTexture: import('playcanvas').Texture,
  isDiscardable: boolean,
): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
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
