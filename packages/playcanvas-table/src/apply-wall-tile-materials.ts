import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial } from 'playcanvas';
import { HAND_TILE_UNLIT_EMISSIVE_INTENSITY } from './hand-tile-materials.js';

const WALL_TOP_CARAMEL_COLOR = new Color(0.85, 0.7, 0.3);

const WALL_SIDE_CARAMEL_COLOR = new Color(0.7812, 0.6552, 0.3192);

const WALL_SIDE_CREAM_COLOR = new Color(0.776, 0.76, 0.72);

const WALL_UNDERSIDE_FACE_COLOR = new Color(0.97, 0.95, 0.9);

export type WallTileMaterials = {
  readonly topCaramelMaterial: StandardMaterial;
  readonly sideCaramelMaterial: StandardMaterial;
  readonly sideCreamMaterial: StandardMaterial;
  readonly undersideFaceMaterial: StandardMaterial;
};

function applyWallUnlitSolidMaterial(material: StandardMaterial, color: Color): void {
  material.useLighting = false;
  material.useTonemap = false;
  material.useFog = false;
  material.useSkybox = false;
  material.emissiveIntensity = HAND_TILE_UNLIT_EMISSIVE_INTENSITY;
  material.cull = CULLFACE_NONE;
  material.diffuse = color;
  material.emissive = color.clone();
  material.update();
}

export function applyWallTileTopCaramelMaterial(material: StandardMaterial): void {
  applyWallUnlitSolidMaterial(material, WALL_TOP_CARAMEL_COLOR);
}

export function applyWallTileSideCaramelMaterial(material: StandardMaterial): void {
  applyWallUnlitSolidMaterial(material, WALL_SIDE_CARAMEL_COLOR);
}

export function applyWallTileSideCreamMaterial(material: StandardMaterial): void {
  applyWallUnlitSolidMaterial(material, WALL_SIDE_CREAM_COLOR);
}

export function applyWallTileUndersideFaceMaterial(material: StandardMaterial): void {
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  applyWallUnlitSolidMaterial(material, WALL_UNDERSIDE_FACE_COLOR);
}

export function createWallTileMaterials(): WallTileMaterials {
  const materials: WallTileMaterials = {
    topCaramelMaterial: new StandardMaterial(),
    sideCaramelMaterial: new StandardMaterial(),
    sideCreamMaterial: new StandardMaterial(),
    undersideFaceMaterial: new StandardMaterial(),
  };
  applyWallTileMaterials(materials);
  return materials;
}

export function applyWallTileMaterials(materials: WallTileMaterials): void {
  applyWallTileTopCaramelMaterial(materials.topCaramelMaterial);
  applyWallTileSideCaramelMaterial(materials.sideCaramelMaterial);
  applyWallTileSideCreamMaterial(materials.sideCreamMaterial);
  applyWallTileUndersideFaceMaterial(materials.undersideFaceMaterial);
}
