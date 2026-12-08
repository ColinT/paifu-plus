import {
  HAND_SLOT_PITCH_UNITS,
  HAND_TSUMO_SLOT_GAP_UNITS,
} from './amos-tile-product-dimensions.js';
import { HandTileSlotKind } from './hand-tile-slot-kind.js';
import type { TableHandTile } from './table-view-model.js';

/** Screen UI design resolution (PlayCanvas Screen reference). */
export const HAND_UI_REFERENCE_WIDTH_PX = 1280;
export const HAND_UI_REFERENCE_HEIGHT_PX = 720;

export const HAND_UI_STRIP_HEIGHT_PX = 196;

/** Gapless slot pitch in screen pixels. */
export const HAND_UI_SLOT_WIDTH_PX = 56;

export const HAND_UI_TILE_DISPLAY_WIDTH_PX = 50;

export const HAND_UI_HOVER_LIFT_PX = 46;

/** Gap between the bottom edge of the screen and the bottom edge of a hand tile slot. */
export const HAND_UI_SLOT_BOTTOM_PADDING_PX = 24;

export const HAND_UI_STRIP_FELT_COLOR_HEX = '#2a8d57';

export function getHandUiSlotCenterPositionsPx(
  handTiles: readonly TableHandTile[],
): readonly number[] {
  if (handTiles.length === 0) {
    return [];
  }
  const tsumoGapPx = (HAND_TSUMO_SLOT_GAP_UNITS / HAND_SLOT_PITCH_UNITS) * HAND_UI_SLOT_WIDTH_PX;
  const rawPositions: number[] = [];
  let currentX = 0;
  for (let index = 0; index < handTiles.length; index++) {
    rawPositions.push(currentX);
    if (index >= handTiles.length - 1) {
      break;
    }
    currentX += HAND_UI_SLOT_WIDTH_PX;
    if (handTiles[index + 1].slotKind === HandTileSlotKind.Tsumo) {
      currentX += tsumoGapPx;
    }
  }
  const rowStartX = rawPositions[0] ?? 0;
  const rowEndX = rawPositions[rawPositions.length - 1] ?? 0;
  const rowCenterX = (rowStartX + rowEndX) * 0.5;
  return rawPositions.map((positionX) => positionX - rowCenterX);
}
