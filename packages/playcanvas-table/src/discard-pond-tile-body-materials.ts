import { StandardMaterial } from 'playcanvas';
import {
  createDiscardTileSideCaramelMaterial,
  createDiscardTileSideCreamMaterial,
  createHandTileBackMaterial,
  getDiscardTileSideCaramelColor,
  getDiscardTileSideCreamColor,
  getHandTileFlatBackColor,
  setHandTileSolidColorMaterial,
} from './hand-tile-materials.js';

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

export function setDiscardPondTileBodyMaterials(
  materials: DiscardPondTileBodyMaterials,
  isTsumogiri = false,
): void {
  setHandTileSolidColorMaterial(
    materials.sideCaramelMaterial,
    getDiscardTileSideCaramelColor(isTsumogiri),
  );
  setHandTileSolidColorMaterial(
    materials.sideCreamMaterial,
    getDiscardTileSideCreamColor(isTsumogiri),
  );
}

export function createSeatHandTileBodyMaterials(): SeatHandTileBodyMaterials {
  return {
    ...createDiscardPondTileBodyMaterials(),
    flatBackMaterial: createHandTileBackMaterial(),
  };
}

export function setSeatHandTileBodyMaterials(
  materials: SeatHandTileBodyMaterials,
  isTsumogiri = false,
): void {
  setDiscardPondTileBodyMaterials(materials, isTsumogiri);
  setHandTileSolidColorMaterial(materials.flatBackMaterial, getHandTileFlatBackColor(isTsumogiri));
}
