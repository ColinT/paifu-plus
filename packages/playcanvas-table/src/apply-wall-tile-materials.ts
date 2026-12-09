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

export function applyWallTileTopMaterial(
  material: StandardMaterial,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  const topFaceColor = getWallColorFromTuning(
    tuning,
    WallTileTuningKey.TopRed,
    WallTileTuningKey.TopGreen,
    WallTileTuningKey.TopBlue,
  );
  applyWallUnlitSolidMaterial(material, topFaceColor, tuning);
}

export function createWallTileTopMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileTopMaterial(material, tuning);
  return material;
}

export function createWallTileSideCaramelMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileBodyMaterials(material, undefined, tuning);
  return material;
}

export function createWallTileSideTopMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileBodyMaterials(undefined, material, tuning);
  return material;
}

export function applyWallTileBodyMaterials(
  caramelMaterial: StandardMaterial | undefined,
  creamMaterial: StandardMaterial | undefined,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  if (caramelMaterial instanceof StandardMaterial) {
    const sideCaramelColor = getWallColorFromTuning(
      tuning,
      WallTileTuningKey.SideCaramelRed,
      WallTileTuningKey.SideCaramelGreen,
      WallTileTuningKey.SideCaramelBlue,
    );
    applyWallUnlitSolidMaterial(caramelMaterial, sideCaramelColor, tuning);
  }
  if (creamMaterial instanceof StandardMaterial) {
    const sideTopColor = getWallColorFromTuning(
      tuning,
      WallTileTuningKey.SideTopRed,
      WallTileTuningKey.SideTopGreen,
      WallTileTuningKey.SideTopBlue,
    );
    applyWallUnlitSolidMaterial(creamMaterial, sideTopColor, tuning);
  }
}
