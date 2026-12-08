import {
  HAND_SLOT_PITCH_UNITS,
  HAND_TSUMO_SLOT_GAP_UNITS,
} from './amos-tile-product-dimensions.js';
import { HandTileSlotKind } from './hand-tile-slot-kind.js';
import type { TableHandTile } from './table-view-model.js';

export function getHandRowCenterPositions(handTiles: readonly TableHandTile[]): readonly number[] {
  if (handTiles.length === 0) {
    return [];
  }
  const rawPositions: number[] = [];
  let currentX = 0;
  for (let index = 0; index < handTiles.length; index++) {
    rawPositions.push(currentX);
    if (index >= handTiles.length - 1) {
      break;
    }
    currentX += HAND_SLOT_PITCH_UNITS;
    if (handTiles[index + 1].slotKind === HandTileSlotKind.Tsumo) {
      currentX += HAND_TSUMO_SLOT_GAP_UNITS;
    }
  }
  const rowStartX = rawPositions[0] ?? 0;
  const rowEndX = rawPositions[rawPositions.length - 1] ?? 0;
  const rowCenterX = (rowStartX + rowEndX) * 0.5;
  return rawPositions.map((positionX) => positionX - rowCenterX);
}

export function getHandRowSpan(handTiles: readonly TableHandTile[]): number {
  const centerPositions = getHandRowCenterPositions(handTiles);
  if (centerPositions.length === 0) {
    return 0;
  }
  const rowStartX = centerPositions[0] ?? 0;
  const rowEndX = centerPositions[centerPositions.length - 1] ?? 0;
  return rowEndX - rowStartX;
}
