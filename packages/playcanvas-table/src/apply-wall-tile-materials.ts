import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial } from 'playcanvas';
import {
  getWallTileTuningValues,
  WallTileTuningKey,
  type WallTileTuningValues,
} from './table-wall-tile-tuning.js';

function getWallColorFromTuning(
  tuning: WallTileTuningValues,
  redKey: WallTileTuningKey,
  greenKey: WallTileTuningKey,
  blueKey: WallTileTuningKey,
): Color {
  return new Color(tuning[redKey], tuning[greenKey], tuning[blueKey]);
}

function applyWallUnlitSolidMaterial(
  material: StandardMaterial,
  color: Color,
  tuning: WallTileTuningValues,
): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = tuning[WallTileTuningKey.UnlitEmissiveIntensity];
  material.cull = CULLFACE_NONE;
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
}

export function applyWallTileTopCaramelMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const TopCaramelColor = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.TopCaramelRed,
    WallTileTuningKey.TopCaramelGreen,
    WallTileTuningKey.TopCaramelBlue,
  );
  applyWallUnlitSolidMaterial(material, TopCaramelColor, tuning);
}

export function applyWallTileSideCreamMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const SideCreamColor = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.SideCreamRed,
    WallTileTuningKey.SideCreamGreen,
    WallTileTuningKey.SideCreamBlue,
  );
  applyWallUnlitSolidMaterial(material, SideCreamColor, tuning);
}

export function applyWallTileTopFaceMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  const topFaceColor = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.UndersideFaceRed,
    WallTileTuningKey.UndersideFaceGreen,
    WallTileTuningKey.UndersideFaceBlue,
  );
  applyWallUnlitSolidMaterial(material, topFaceColor, tuning);
}

export function createWallTileTopCaramelMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileTopCaramelMaterial(material, tuning);
  return material;
}

export function createWallTileSideCreamMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileSideCreamMaterial(material, tuning);
  return material;
}

export function createWallTileTopFaceMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileTopFaceMaterial(material, tuning);
  return material;
}

export function applyWallTileMaterials(
  TopCaramelMaterial: StandardMaterial,
  SideCreamMaterial: StandardMaterial,
  topFaceMaterial: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  applyWallTileTopCaramelMaterial(TopCaramelMaterial, tuning);
  applyWallTileSideCreamMaterial(SideCreamMaterial, tuning);
  applyWallTileTopFaceMaterial(topFaceMaterial, tuning);
}
