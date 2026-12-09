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

export function applyWallTileSideCaramelMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const sideCaramelColor = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.SideCaramelRed,
    WallTileTuningKey.SideCaramelGreen,
    WallTileTuningKey.SideCaramelBlue,
  );
  applyWallUnlitSolidMaterial(material, sideCaramelColor, tuning);
}

export function applyWallTileTopCaramelMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const topCaramelColor = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.TopCaramelRed,
    WallTileTuningKey.TopCaramelGreen,
    WallTileTuningKey.TopCaramelBlue,
  );
  applyWallUnlitSolidMaterial(material, topCaramelColor, tuning);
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
    WallTileTuningKey.TopFaceRed,
    WallTileTuningKey.TopFaceGreen,
    WallTileTuningKey.TopFaceBlue,
  );
  applyWallUnlitSolidMaterial(material, topFaceColor, tuning);
}

export function createWallTileSideCaramelMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileSideCaramelMaterial(material, tuning);
  return material;
}

export function createWallTileTopCaramelMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileTopCaramelMaterial(material, tuning);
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
  sideCaramelMaterial: StandardMaterial,
  topCaramelMaterial: StandardMaterial,
  topFaceMaterial: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  applyWallTileSideCaramelMaterial(sideCaramelMaterial, tuning);
  applyWallTileTopCaramelMaterial(topCaramelMaterial, tuning);
  applyWallTileTopFaceMaterial(topFaceMaterial, tuning);
}
