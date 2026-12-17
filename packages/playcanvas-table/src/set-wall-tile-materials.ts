import { BLEND_NORMAL, Color, CULLFACE_NONE, StandardMaterial } from 'playcanvas';
import { HAND_TILE_UNLIT_EMISSIVE_INTENSITY } from './hand-tile-materials.js';

const WALL_TOP_CARAMEL_COLOR = new Color(0.85, 0.7, 0.3);

const WALL_SIDE_CARAMEL_COLOR = new Color(0.7812, 0.6552, 0.3192);

const WALL_SIDE_CREAM_COLOR = new Color(0.776, 0.76, 0.72);

const WALL_UNDERSIDE_FACE_COLOR = new Color(0.97, 0.95, 0.9);

/** Debug: multiply unlit wall colors so dead-wall slots are obvious on the felt. */
const WALL_DEAD_WALL_DEBUG_COLOR_SCALE = 0.38;

export type WallTileMaterials = {
  readonly topCaramelMaterial: StandardMaterial;
  readonly sideCaramelMaterial: StandardMaterial;
  readonly sideCreamMaterial: StandardMaterial;
  readonly undersideFaceMaterial: StandardMaterial;
};

function setWallUnlitSolidMaterial(material: StandardMaterial, color: Color): void {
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

export function setWallTileTopCaramelMaterial(material: StandardMaterial): void {
  setWallUnlitSolidMaterial(material, WALL_TOP_CARAMEL_COLOR);
}

export function setWallTileSideCaramelMaterial(material: StandardMaterial): void {
  setWallUnlitSolidMaterial(material, WALL_SIDE_CARAMEL_COLOR);
}

export function setWallTileSideCreamMaterial(material: StandardMaterial): void {
  setWallUnlitSolidMaterial(material, WALL_SIDE_CREAM_COLOR);
}

export function setWallTileUndersideFaceMaterial(material: StandardMaterial): void {
  material.emissiveMap = null;
  material.opacityMap = null;
  material.blendType = BLEND_NORMAL;
  setWallUnlitSolidMaterial(material, WALL_UNDERSIDE_FACE_COLOR);
}

export function createWallTileMaterials(): WallTileMaterials {
  const materials: WallTileMaterials = {
    topCaramelMaterial: new StandardMaterial(),
    sideCaramelMaterial: new StandardMaterial(),
    sideCreamMaterial: new StandardMaterial(),
    undersideFaceMaterial: new StandardMaterial(),
  };
  setWallTileMaterials(materials);
  return materials;
}

export function setWallTileMaterials(materials: WallTileMaterials): void {
  setWallTileTopCaramelMaterial(materials.topCaramelMaterial);
  setWallTileSideCaramelMaterial(materials.sideCaramelMaterial);
  setWallTileSideCreamMaterial(materials.sideCreamMaterial);
  setWallTileUndersideFaceMaterial(materials.undersideFaceMaterial);
}

function scaleWallUnlitMaterialColor(material: StandardMaterial, scale: number): void {
  material.diffuse.r *= scale;
  material.diffuse.g *= scale;
  material.diffuse.b *= scale;
  material.emissive.r *= scale;
  material.emissive.g *= scale;
  material.emissive.b *= scale;
  material.update();
}

/** Darkens the four face-down wall materials (debug visualization of dead-wall draw-order slots). */
export function setWallTileMaterialsDeadWallDebugTint(materials: WallTileMaterials): void {
  setWallTileMaterials(materials);
  scaleWallUnlitMaterialColor(materials.topCaramelMaterial, WALL_DEAD_WALL_DEBUG_COLOR_SCALE);
  scaleWallUnlitMaterialColor(materials.sideCaramelMaterial, WALL_DEAD_WALL_DEBUG_COLOR_SCALE);
  scaleWallUnlitMaterialColor(materials.sideCreamMaterial, WALL_DEAD_WALL_DEBUG_COLOR_SCALE);
  scaleWallUnlitMaterialColor(materials.undersideFaceMaterial, WALL_DEAD_WALL_DEBUG_COLOR_SCALE);
}
