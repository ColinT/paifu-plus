import { StandardMaterial } from 'playcanvas';
import {
  createDiscardTileSideCaramelMaterial,
  createDiscardTileSideCreamMaterial,
  getDiscardTileSideCaramelColor,
  getDiscardTileSideCreamColor,
  setHandTileSolidColorMaterial,
} from './hand-tile-materials.js';

/** Side band materials on a face-up discard / wall body mesh (lower caramel + upper cream). */
export type DiscardPondTileBodyMaterials = {
  readonly sideCaramelMaterial: StandardMaterial;
  readonly sideCreamMaterial: StandardMaterial;
};

export function createDiscardPondTileBodyMaterials(): DiscardPondTileBodyMaterials {
  return {
    sideCaramelMaterial: createDiscardTileSideCaramelMaterial(),
    sideCreamMaterial: createDiscardTileSideCreamMaterial(),
  };
}

export function applyDiscardPondTileBodyMaterials(materials: DiscardPondTileBodyMaterials): void {
  setHandTileSolidColorMaterial(materials.sideCaramelMaterial, getDiscardTileSideCaramelColor());
  setHandTileSolidColorMaterial(materials.sideCreamMaterial, getDiscardTileSideCreamColor());
}
