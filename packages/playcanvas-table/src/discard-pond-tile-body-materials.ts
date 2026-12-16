import { StandardMaterial } from 'playcanvas';
import {
  createDiscardTileSideCaramelMaterial,
  createDiscardTileSideCreamMaterial,
  createHandTileBackMaterial,
  getDiscardTileSideCaramelColor,
  getDiscardTileSideCreamColor,
  getHandTileFlatBackColor,
  getTsumogiriDiscardTileFlatBackColor,
  getTsumogiriDiscardTileSideCaramelColor,
  getTsumogiriDiscardTileSideCreamColor,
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

export function setDiscardPondTileBodyMaterials(materials: DiscardPondTileBodyMaterials): void {
  setHandTileSolidColorMaterial(materials.sideCaramelMaterial, getDiscardTileSideCaramelColor());
  setHandTileSolidColorMaterial(materials.sideCreamMaterial, getDiscardTileSideCreamColor());
}

export function setTsumogiriDiscardPondTileBodyMaterials(
  materials: DiscardPondTileBodyMaterials,
): void {
  setHandTileSolidColorMaterial(
    materials.sideCaramelMaterial,
    getTsumogiriDiscardTileSideCaramelColor(),
  );
  setHandTileSolidColorMaterial(
    materials.sideCreamMaterial,
    getTsumogiriDiscardTileSideCreamColor(),
  );
}

export function createSeatHandTileBodyMaterials(): SeatHandTileBodyMaterials {
  return {
    ...createDiscardPondTileBodyMaterials(),
    flatBackMaterial: createHandTileBackMaterial(),
  };
}

export function setSeatHandTileBodyMaterials(materials: SeatHandTileBodyMaterials): void {
  setDiscardPondTileBodyMaterials(materials);
  setHandTileSolidColorMaterial(materials.flatBackMaterial, getHandTileFlatBackColor());
}

export function setTsumogiriSeatHandTileBodyMaterials(materials: SeatHandTileBodyMaterials): void {
  setTsumogiriDiscardPondTileBodyMaterials(materials);
  setHandTileSolidColorMaterial(materials.flatBackMaterial, getTsumogiriDiscardTileFlatBackColor());
}
