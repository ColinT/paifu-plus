import { StandardMaterial } from 'playcanvas';
import {
  createDiscardTileSideCaramelMaterial,
  createDiscardTileSideCreamMaterial,
  createHandTileBackMaterial,
  getDiscardTileSideCaramelColor,
  getDiscardTileSideCreamColor,
  setHandTileSolidColorMaterial,
} from './hand-tile-materials.js';
import { getHandTileBackColorFromTuning } from './table-hand-tile-color-tuning.js';

/** Side band materials on a face-up discard / wall body mesh (lower caramel + upper cream). */
export type DiscardPondTileBodyMaterials = {
  readonly sideCaramelMaterial: StandardMaterial;
  readonly sideCreamMaterial: StandardMaterial;
};

/** Seat hands: side bands plus flat -Y back cap (same mesh slot as wall top caramel). */
export type SeatHandTileBodyMaterials = DiscardPondTileBodyMaterials & {
  readonly flatBackMaterial: StandardMaterial;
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

export function createSeatHandTileBodyMaterials(): SeatHandTileBodyMaterials {
  return {
    ...createDiscardPondTileBodyMaterials(),
    flatBackMaterial: createHandTileBackMaterial(),
  };
}

export function applySeatHandTileBodyMaterials(materials: SeatHandTileBodyMaterials): void {
  applyDiscardPondTileBodyMaterials(materials);
  setHandTileSolidColorMaterial(materials.flatBackMaterial, getHandTileBackColorFromTuning());
}
