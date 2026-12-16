import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial, Texture } from 'playcanvas';
import { getTableDiscardAlignmentTuningValues } from './table-discard-alignment-tuning.js';
import {
  createDefaultTableLightingTuning,
  type TableLightingTuningValues,
} from './table-lighting-tuning.js';

/** Flat -Y back cap (caramel). */
export const HAND_TILE_BACK_COLOR = new Color(0.93, 0.78, 0.38);

/** +Y face ivory / `front.svg` cream family. */
export const HAND_TILE_TOP_CREAM_COLOR = new Color(0.97, 0.95, 0.9);

/** Lower side-band caramel. */
export const HAND_TILE_SIDE_CARAMEL_COLOR = new Color(0.7812, 0.6552, 0.3192);

/** Upper side-band cream is face ivory scaled by this gain. */
export const HAND_TILE_SIDE_CREAM_GAIN = 0.76;

export const HAND_TILE_FACE_EMISSIVE_TINT = new Color(1, 1, 1);

/** Shared unlit emissive intensity for hand, discard, wall, and seat tiles. */
export const HAND_TILE_UNLIT_EMISSIVE_INTENSITY = 0.8;

/** Non-discardable hand tile grey overlay. */
export const HAND_TILE_FACE_DISABLED_TINT = new Color(0.58, 0.6, 0.64);

export function getTableLightingTuningValues(): TableLightingTuningValues {
  return createDefaultTableLightingTuning();
}

/** @deprecated Read {@link getTableLightingTuningValues} `feltSurfaceEmissiveGain` instead. */
export function getTableFeltSurfaceEmissiveGain(): number {
  return getTableLightingTuningValues().feltSurfaceEmissiveGain;
}

function setUnlitHandMaterial(material: StandardMaterial): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = HAND_TILE_UNLIT_EMISSIVE_INTENSITY;
  material.cull = CULLFACE_NONE;
}

function setUnlitFeltSurfaceMaterial(
  material: StandardMaterial,
  tuning: TableLightingTuningValues,
): void {
  void tuning;
  setUnlitHandMaterial(material);
}

function setAlphaFromEmissiveTexture(material: StandardMaterial, faceTexture: Texture): void {
  material.blendType = BLEND_NORMAL;
  material.opacityMap = faceTexture;
  material.opacityMapChannel = 'a';
}

function getTableFeltEmissiveTint(isFullColor: boolean, tuning: TableLightingTuningValues): Color {
  const gain = tuning.feltSurfaceEmissiveGain;
  if (isFullColor) {
    return new Color(gain, gain, gain);
  }
  return new Color(
    HAND_TILE_FACE_DISABLED_TINT.r * gain,
    HAND_TILE_FACE_DISABLED_TINT.g * gain,
    HAND_TILE_FACE_DISABLED_TINT.b * gain,
  );
}

function getTsumogiriDiscardColorGain(): number {
  return getTableDiscardAlignmentTuningValues().tsumogiriFaceEmissiveGain;
}

export function createHandTileSolidColorMaterial(color: Color): StandardMaterial {
  const material = new StandardMaterial();
  setUnlitHandMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
  return material;
}

export function setHandTileSolidColorMaterial(material: StandardMaterial, color: Color): void {
  setUnlitHandMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
}

function scaleHandTileColor(base: Color, gain: number): Color {
  return new Color(base.r * gain, base.g * gain, base.b * gain);
}

export function getDiscardTileSideCaramelColor(): Color {
  return HAND_TILE_SIDE_CARAMEL_COLOR.clone();
}

export function getTsumogiriDiscardTileSideCaramelColor(): Color {
  return scaleHandTileColor(HAND_TILE_SIDE_CARAMEL_COLOR, getTsumogiriDiscardColorGain());
}

export function getDiscardTileSideCreamColor(): Color {
  return scaleHandTileColor(HAND_TILE_TOP_CREAM_COLOR, HAND_TILE_SIDE_CREAM_GAIN);
}

export function getTsumogiriDiscardTileSideCreamColor(): Color {
  return scaleHandTileColor(getDiscardTileSideCreamColor(), getTsumogiriDiscardColorGain());
}

export function getHandTileFlatBackColor(): Color {
  return HAND_TILE_BACK_COLOR.clone();
}

export function getTsumogiriDiscardTileFlatBackColor(): Color {
  return scaleHandTileColor(HAND_TILE_BACK_COLOR, getTsumogiriDiscardColorGain());
}

export function createHandTileBackMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(getHandTileFlatBackColor());
}

export function createHandTileTopCreamMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(HAND_TILE_TOP_CREAM_COLOR);
}

export function createDiscardTileSideCaramelMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(getDiscardTileSideCaramelColor());
}

export function createDiscardTileSideCreamMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(getDiscardTileSideCreamColor());
}

export function createTableFeltFaceMaterial(
  faceTexture: Texture,
  isFullColor: boolean,
): StandardMaterial {
  const tuning = getTableLightingTuningValues();
  const material = new StandardMaterial();
  setUnlitFeltSurfaceMaterial(material, tuning);
  material.emissiveMap = faceTexture;
  setAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getTableFeltEmissiveTint(isFullColor, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function setTableFeltFaceMaterial(material: StandardMaterial, isFullColor: boolean): void {
  const tuning = getTableLightingTuningValues();
  setUnlitFeltSurfaceMaterial(material, tuning);
  const emissiveTint = getTableFeltEmissiveTint(isFullColor, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
}

export function createHandTileFaceMaterial(faceTexture: Texture): StandardMaterial {
  const material = new StandardMaterial();
  setUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
  setAlphaFromEmissiveTexture(material, faceTexture);
  material.diffuse = HAND_TILE_FACE_EMISSIVE_TINT.clone();
  material.emissive = HAND_TILE_FACE_EMISSIVE_TINT.clone();
  material.update();
  return material;
}

export function createDiscardPondTileFaceMaterial(faceTexture: Texture): StandardMaterial {
  const material = new StandardMaterial();
  setUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
  setAlphaFromEmissiveTexture(material, faceTexture);
  material.diffuse = HAND_TILE_FACE_EMISSIVE_TINT.clone();
  material.emissive = HAND_TILE_FACE_EMISSIVE_TINT.clone();
  material.update();
  return material;
}

export function createTsumogiriDiscardPondTileFaceMaterial(faceTexture: Texture): StandardMaterial {
  const material = new StandardMaterial();
  setUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
  setAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = scaleHandTileColor(
    HAND_TILE_FACE_EMISSIVE_TINT,
    getTsumogiriDiscardColorGain(),
  );
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

/** Concealed wall top: discard pond face emissive, no tile texture. */
export function createDiscardPondBlankTopMaterial(): StandardMaterial {
  const material = new StandardMaterial();
  setUnlitHandMaterial(material);
  const color = HAND_TILE_TOP_CREAM_COLOR.clone();
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
  return material;
}

export function setDiscardPondBlankTopMaterial(material: StandardMaterial): void {
  setUnlitHandMaterial(material);
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  const color = HAND_TILE_TOP_CREAM_COLOR.clone();
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
}

export function createHandStripBackdropMaterial(color: Color): StandardMaterial {
  return createHandTileSolidColorMaterial(color);
}
