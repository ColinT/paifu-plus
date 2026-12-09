import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial, Texture } from 'playcanvas';
import {
  DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN,
  DISCARD_TILE_SIDE_CREAM_COLOR_GAIN,
} from './tile-dimensions.js';
import { getTableDiscardAlignmentTuningValues } from './table-discard-alignment-tuning.js';
import {
  createDefaultTableLightingTuning,
  type TableLightingTuningValues,
} from './table-lighting-tuning.js';

/** Standard mahjong tile back (yellow/caramel). */
export const HAND_TILE_BACK_COLOR = new Color(0.93, 0.78, 0.38);

/** Face ivory / `front.svg` cream family. */
export const HAND_TILE_TOP_CREAM_COLOR = new Color(0.97, 0.95, 0.9);

/** Non-discardable hand tile grey overlay. */
export const HAND_TILE_FACE_DISABLED_TINT = new Color(0.58, 0.6, 0.64);

export function getTableLightingTuningValues(): TableLightingTuningValues {
  return createDefaultTableLightingTuning();
}

/** @deprecated Read {@link getTableLightingTuningValues} `feltSurfaceEmissiveGain` instead. */
export function getTableFeltSurfaceEmissiveGain(): number {
  return getTableLightingTuningValues().feltSurfaceEmissiveGain;
}

function applyUnlitHandMaterial(
  material: StandardMaterial,
  tuning: TableLightingTuningValues,
): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = tuning.unlitEmissiveIntensity;
  material.cull = CULLFACE_NONE;
}

function applyUnlitFeltSurfaceMaterial(
  material: StandardMaterial,
  tuning: TableLightingTuningValues,
): void {
  applyUnlitHandMaterial(material, tuning);
}

function applyAlphaFromEmissiveTexture(material: StandardMaterial, faceTexture: Texture): void {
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

function getHandFaceEmissiveTint(isDiscardable: boolean, tuning: TableLightingTuningValues): Color {
  if (isDiscardable) {
    return new Color(
      tuning.handFaceEmissiveRed,
      tuning.handFaceEmissiveGreen,
      tuning.handFaceEmissiveBlue,
    );
  }
  return HAND_TILE_FACE_DISABLED_TINT.clone();
}

function getDiscardPondFaceEmissiveTint(
  isTsumogiri: boolean,
  tuning: TableLightingTuningValues,
): Color {
  const fullBrightnessTint = getHandFaceEmissiveTint(true, tuning);
  if (!isTsumogiri) {
    return fullBrightnessTint;
  }
  const faceGain = getTableDiscardAlignmentTuningValues().tsumogiriFaceEmissiveGain;
  return new Color(
    fullBrightnessTint.r * faceGain,
    fullBrightnessTint.g * faceGain,
    fullBrightnessTint.b * faceGain,
  );
}

export function createHandTileSolidColorMaterial(color: Color): StandardMaterial {
  const tuning = getTableLightingTuningValues();
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material, tuning);
  material.diffuse = color;
  material.emissive = color;
  material.update();
  return material;
}

export function setHandTileSolidColorMaterial(material: StandardMaterial, color: Color): void {
  const tuning = getTableLightingTuningValues();
  applyUnlitHandMaterial(material, tuning);
  material.diffuse = color;
  material.emissive = color;
  material.update();
}

function scaleHandTileColor(base: Color, gain: number): Color {
  return new Color(base.r * gain, base.g * gain, base.b * gain);
}

export function getDiscardTileSideCaramelColor(): Color {
  return scaleHandTileColor(HAND_TILE_BACK_COLOR, DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN);
}

export function getDiscardTileSideCreamColor(): Color {
  return scaleHandTileColor(HAND_TILE_TOP_CREAM_COLOR, DISCARD_TILE_SIDE_CREAM_COLOR_GAIN);
}

export function createHandTileBackMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(HAND_TILE_BACK_COLOR);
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
  applyUnlitFeltSurfaceMaterial(material, tuning);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getTableFeltEmissiveTint(isFullColor, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function setTableFeltFaceMaterial(material: StandardMaterial, isFullColor: boolean): void {
  const tuning = getTableLightingTuningValues();
  applyUnlitFeltSurfaceMaterial(material, tuning);
  const emissiveTint = getTableFeltEmissiveTint(isFullColor, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
}

export function createHandTileFaceMaterial(
  faceTexture: Texture,
  isDiscardable: boolean,
): StandardMaterial {
  const tuning = getTableLightingTuningValues();
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material, tuning);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getHandFaceEmissiveTint(isDiscardable, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function setHandTileFaceMaterial(material: StandardMaterial, isDiscardable: boolean): void {
  const tuning = getTableLightingTuningValues();
  applyUnlitHandMaterial(material, tuning);
  const emissiveTint = getHandFaceEmissiveTint(isDiscardable, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
}

export function createDiscardPondTileFaceMaterial(
  faceTexture: Texture,
  isTsumogiri: boolean,
): StandardMaterial {
  const tuning = getTableLightingTuningValues();
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material, tuning);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getDiscardPondFaceEmissiveTint(isTsumogiri, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function setDiscardPondTileFaceMaterial(
  material: StandardMaterial,
  isTsumogiri: boolean,
): void {
  const tuning = getTableLightingTuningValues();
  applyUnlitHandMaterial(material, tuning);
  const emissiveTint = getDiscardPondFaceEmissiveTint(isTsumogiri, tuning);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
}

function getDiscardPondSolidFaceColor(baseColor: Color, isTsumogiri: boolean): Color {
  const tuning = getTableLightingTuningValues();
  const faceTint = getDiscardPondFaceEmissiveTint(isTsumogiri, tuning);
  return new Color(baseColor.r * faceTint.r, baseColor.g * faceTint.g, baseColor.b * faceTint.b);
}

/** Concealed wall top: discard pond face emissive, no tile texture. */
export function createDiscardPondBlankTopMaterial(): StandardMaterial {
  const tuning = getTableLightingTuningValues();
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material, tuning);
  const color = getDiscardPondSolidFaceColor(HAND_TILE_TOP_CREAM_COLOR, false);
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
  return material;
}

export function setDiscardPondBlankTopMaterial(material: StandardMaterial): void {
  const tuning = getTableLightingTuningValues();
  applyUnlitHandMaterial(material, tuning);
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  const color = getDiscardPondSolidFaceColor(HAND_TILE_TOP_CREAM_COLOR, false);
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
}

export function applyDiscardPondTileBodyMaterials(
  caramelMaterial: StandardMaterial | undefined,
  creamMaterial: StandardMaterial | undefined,
): void {
  if (caramelMaterial instanceof StandardMaterial) {
    setHandTileSolidColorMaterial(caramelMaterial, getDiscardTileSideCaramelColor());
  }
  if (creamMaterial instanceof StandardMaterial) {
    setHandTileSolidColorMaterial(creamMaterial, getDiscardTileSideCreamColor());
  }
}

export function createHandStripBackdropMaterial(color: Color): StandardMaterial {
  return createHandTileSolidColorMaterial(color);
}
