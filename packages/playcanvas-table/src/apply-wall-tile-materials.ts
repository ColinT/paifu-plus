import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial } from 'playcanvas';
import {
  getHandTileColorTuningValue,
  HandTileColorTuningKey,
} from './table-hand-tile-color-tuning.js';
import {
  getWallTileTuningValues,
  WallTileTuningKey,
  type WallTileTuningValues,
} from './table-wall-tile-tuning.js';

export type WallTileMaterials = {
  readonly topCaramelMaterial: StandardMaterial;
  readonly sideCaramelMaterial: StandardMaterial;
  readonly sideCreamMaterial: StandardMaterial;
  readonly undersideFaceMaterial: StandardMaterial;
};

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
  material.emissiveIntensity = getHandTileColorTuningValue(
    HandTileColorTuningKey.UnlitEmissiveIntensity,
  );
  material.cull = CULLFACE_NONE;
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
}

export function applyWallTileTopCaramelMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const color = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.TopCaramelRed,
    WallTileTuningKey.TopCaramelGreen,
    WallTileTuningKey.TopCaramelBlue,
  );
  applyWallUnlitSolidMaterial(material, color, tuning);
}

export function applyWallTileSideCaramelMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const color = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.SideCaramelRed,
    WallTileTuningKey.SideCaramelGreen,
    WallTileTuningKey.SideCaramelBlue,
  );
  applyWallUnlitSolidMaterial(material, color, tuning);
}

export function applyWallTileSideCreamMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  const color = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.SideCreamRed,
    WallTileTuningKey.SideCreamGreen,
    WallTileTuningKey.SideCreamBlue,
  );
  applyWallUnlitSolidMaterial(material, color, tuning);
}

export function applyWallTileUndersideFaceMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  const color = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.UndersideFaceRed,
    WallTileTuningKey.UndersideFaceGreen,
    WallTileTuningKey.UndersideFaceBlue,
  );
  applyWallUnlitSolidMaterial(material, color, tuning);
}

export function createWallTileMaterials(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): WallTileMaterials {
  const materials: WallTileMaterials = {
    topCaramelMaterial: new StandardMaterial(),
    sideCaramelMaterial: new StandardMaterial(),
    sideCreamMaterial: new StandardMaterial(),
    undersideFaceMaterial: new StandardMaterial(),
  };
  applyWallTileMaterials(materials, tuning);
  return materials;
}

export function applyWallTileMaterials(
  materials: WallTileMaterials,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  applyWallTileTopCaramelMaterial(materials.topCaramelMaterial, tuning);
  applyWallTileSideCaramelMaterial(materials.sideCaramelMaterial, tuning);
  applyWallTileSideCreamMaterial(materials.sideCreamMaterial, tuning);
  applyWallTileUndersideFaceMaterial(materials.undersideFaceMaterial, tuning);
}
