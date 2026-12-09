import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial, Texture } from 'playcanvas';
import { getTableDiscardAlignmentTuningValues } from './table-discard-alignment-tuning.js';
import {
  getHandTileBackColorFromTuning,
  getHandTileColorTuningValue,
  getHandTileTopCreamColorFromTuning,
  HandTileColorTuningKey,
} from './table-hand-tile-color-tuning.js';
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

function applyUnlitHandMaterial(material: StandardMaterial): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = getHandTileColorTuningValue(
    HandTileColorTuningKey.UnlitEmissiveIntensity,
  );
  material.cull = CULLFACE_NONE;
}

function applyUnlitFeltSurfaceMaterial(
  material: StandardMaterial,
  tuning: TableLightingTuningValues,
): void {
  void tuning;
  applyUnlitHandMaterial(material);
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

function getHandFaceEmissiveTint(isDiscardable: boolean): Color {
  if (isDiscardable) {
    return new Color(
      getHandTileColorTuningValue(HandTileColorTuningKey.FaceEmissiveRed),
      getHandTileColorTuningValue(HandTileColorTuningKey.FaceEmissiveGreen),
      getHandTileColorTuningValue(HandTileColorTuningKey.FaceEmissiveBlue),
    );
  }
  return HAND_TILE_FACE_DISABLED_TINT.clone();
}

function getDiscardPondFaceEmissiveTint(isTsumogiri: boolean): Color {
  const fullBrightnessTint = getHandFaceEmissiveTint(true);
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
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
  return material;
}

export function setHandTileSolidColorMaterial(material: StandardMaterial, color: Color): void {
  applyUnlitHandMaterial(material);
  material.diffuse = color;
  material.emissive = color;
  material.update();
}

function scaleHandTileColor(base: Color, gain: number): Color {
  return new Color(base.r * gain, base.g * gain, base.b * gain);
}

export function getDiscardTileSideCaramelColor(): Color {
  return scaleHandTileColor(
    getHandTileBackColorFromTuning(),
    getHandTileColorTuningValue(HandTileColorTuningKey.SideCaramelGain),
  );
}

export function getDiscardTileSideCreamColor(): Color {
  return scaleHandTileColor(
    getHandTileTopCreamColorFromTuning(),
    getHandTileColorTuningValue(HandTileColorTuningKey.SideCreamGain),
  );
}

export function createHandTileBackMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(getHandTileBackColorFromTuning());
}

export function createHandTileTopCreamMaterial(): StandardMaterial {
  return createHandTileSolidColorMaterial(getHandTileTopCreamColorFromTuning());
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
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getHandFaceEmissiveTint(isDiscardable);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function setHandTileFaceMaterial(material: StandardMaterial, isDiscardable: boolean): void {
  applyUnlitHandMaterial(material);
  const emissiveTint = getHandFaceEmissiveTint(isDiscardable);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
}

export function createDiscardPondTileFaceMaterial(
  faceTexture: Texture,
  isTsumogiri: boolean,
): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  material.emissiveMap = faceTexture;
  applyAlphaFromEmissiveTexture(material, faceTexture);
  const emissiveTint = getDiscardPondFaceEmissiveTint(isTsumogiri);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
  return material;
}

export function setDiscardPondTileFaceMaterial(
  material: StandardMaterial,
  isTsumogiri: boolean,
): void {
  applyUnlitHandMaterial(material);
  const emissiveTint = getDiscardPondFaceEmissiveTint(isTsumogiri);
  material.diffuse = emissiveTint.clone();
  material.emissive = emissiveTint;
  material.update();
}

function getDiscardPondSolidFaceColor(baseColor: Color, isTsumogiri: boolean): Color {
  const faceTint = getDiscardPondFaceEmissiveTint(isTsumogiri);
  return new Color(baseColor.r * faceTint.r, baseColor.g * faceTint.g, baseColor.b * faceTint.b);
}

/** Concealed wall top: discard pond face emissive, no tile texture. */
export function createDiscardPondBlankTopMaterial(): StandardMaterial {
  const material = new StandardMaterial();
  applyUnlitHandMaterial(material);
  const color = getDiscardPondSolidFaceColor(getHandTileTopCreamColorFromTuning(), false);
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
  return material;
}

export function setDiscardPondBlankTopMaterial(material: StandardMaterial): void {
  applyUnlitHandMaterial(material);
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  const color = getDiscardPondSolidFaceColor(getHandTileTopCreamColorFromTuning(), false);
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
}

export function createHandStripBackdropMaterial(color: Color): StandardMaterial {
  return createHandTileSolidColorMaterial(color);
}
