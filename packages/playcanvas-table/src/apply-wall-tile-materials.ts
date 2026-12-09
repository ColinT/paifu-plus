import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial } from 'playcanvas';
import { HAND_TILE_BACK_COLOR, HAND_TILE_TOP_CREAM_COLOR } from './hand-tile-materials.js';
import {
  getWallTileTuningValues,
  WallTileTuningKey,
  type WallTileTuningValues,
} from './table-wall-tile-tuning.js';

function scaleColor(base: Color, gain: number): Color {
  return new Color(base.r * gain, base.g * gain, base.b * gain);
}

function getWallTopFaceColor(tuning: WallTileTuningValues): Color {
  const base = new Color(
    tuning[WallTileTuningKey.TopCreamRed],
    tuning[WallTileTuningKey.TopCreamGreen],
    tuning[WallTileTuningKey.TopCreamBlue],
  );
  return new Color(
    base.r * tuning[WallTileTuningKey.TopFaceTintRed],
    base.g * tuning[WallTileTuningKey.TopFaceTintGreen],
    base.b * tuning[WallTileTuningKey.TopFaceTintBlue],
  );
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
  applyWallUnlitSolidMaterial(material, getWallTopFaceColor(tuning), tuning);
}

export function createWallTileTopMaterial(
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): StandardMaterial {
  const material = new StandardMaterial();
  applyWallTileTopMaterial(material, tuning);
  return material;
}

export function applyWallTileBodyMaterials(
  caramelMaterial: StandardMaterial | undefined,
  creamMaterial: StandardMaterial | undefined,
  tuning: WallTileTuningValues = getWallTileTuningValues(),
): void {
  if (caramelMaterial instanceof StandardMaterial) {
    applyWallUnlitSolidMaterial(
      caramelMaterial,
      scaleColor(HAND_TILE_BACK_COLOR, tuning[WallTileTuningKey.SideCaramelGain]),
      tuning,
    );
  }
  if (creamMaterial instanceof StandardMaterial) {
    applyWallUnlitSolidMaterial(
      creamMaterial,
      scaleColor(HAND_TILE_TOP_CREAM_COLOR, tuning[WallTileTuningKey.SideCreamGain]),
      tuning,
    );
  }
}
