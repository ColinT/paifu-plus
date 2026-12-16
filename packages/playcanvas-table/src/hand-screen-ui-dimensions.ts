import { HAND_TILE_SPRITE_TOP_LIP_PX } from './paifu-tile-texture-cache.js';
import {
  HAND_SLOT_PITCH_UNITS,
  HAND_TILE_HOVER_LIFT_HEIGHT_FRACTION,
  HAND_TSUMO_SLOT_GAP_UNITS,
} from './tile-dimensions.js';
import { HandTileSlotKind } from './hand-tile-slot-kind.js';
import type { TableHandTile } from './table-view-model.js';

/** Screen UI design resolution (PlayCanvas Screen reference). */
export const HAND_UI_REFERENCE_WIDTH_PX = 1280;
export const HAND_UI_REFERENCE_HEIGHT_PX = 720;

/** Gapless slot pitch in screen pixels (display width matches for no seam). */
export const HAND_UI_SLOT_WIDTH_PX = 56;

export const HAND_UI_TILE_DISPLAY_WIDTH_PX = HAND_UI_SLOT_WIDTH_PX;

/** Full hand sprite height in screen pixels (face + caramel lip). */
export const HAND_UI_TILE_FACE_HEIGHT_PX =
  (HAND_UI_TILE_DISPLAY_WIDTH_PX * (400 + HAND_TILE_SPRITE_TOP_LIP_PX)) / 300;

export const HAND_UI_HOVER_LIFT_PX =
  HAND_UI_TILE_FACE_HEIGHT_PX * HAND_TILE_HOVER_LIFT_HEIGHT_FRACTION;

/** Gap between the bottom edge of the screen and the bottom edge of a hand tile slot. */
export const HAND_UI_SLOT_BOTTOM_PADDING_PX = 24;

const HAND_UI_TSUMO_GAP_PX =
  (HAND_TSUMO_SLOT_GAP_UNITS / HAND_SLOT_PITCH_UNITS) * HAND_UI_SLOT_WIDTH_PX;

function getHandUiLayoutRowLeftPositionsPx(
  layoutSlotCount: number,
  isTsumoGapBeforeLastSlot: boolean,
): readonly number[] {
  const rawPositions: number[] = [];
  let currentX = 0;
  for (let index = 0; index < layoutSlotCount; index += 1) {
    rawPositions.push(currentX);
    if (index >= layoutSlotCount - 1) {
      break;
    }
    currentX += HAND_UI_SLOT_WIDTH_PX;
    if (isTsumoGapBeforeLastSlot && index === layoutSlotCount - 2) {
      currentX += HAND_UI_TSUMO_GAP_PX;
    }
  }
  return rawPositions;
}

/** Player-left edge stays at the full-hand layout; shorter hands keep the left slots. */
export function getHandUiSlotCenterPositionsPx(
  handTiles: readonly TableHandTile[],
  normalHandSize: number,
): readonly number[] {
  if (handTiles.length === 0) {
    return [];
  }
  const layoutSlotCount = Math.max(normalHandSize, handTiles.length);
  const hasTsumoGapInHand =
    handTiles.length > 1 &&
    handTiles[handTiles.length - 1]?.slotKind === HandTileSlotKind.Tsumo;
  const fullRowLeftPositions = getHandUiLayoutRowLeftPositionsPx(
    layoutSlotCount,
    hasTsumoGapInHand,
  );
  const halfTsumoGapPx = hasTsumoGapInHand ? HAND_UI_TSUMO_GAP_PX / 2 : 0;
  const adjustedLeftPositionsPx = handTiles.map((_handTile, index) => {
    let leftPx = fullRowLeftPositions[index] ?? 0;
    if (!hasTsumoGapInHand) {
      return leftPx;
    }
    if (index === handTiles.length - 1) {
      return leftPx + halfTsumoGapPx;
    }
    if (index === handTiles.length - 2) {
      return leftPx - halfTsumoGapPx;
    }
    return leftPx;
  });
  const rowCenterX =
    ((adjustedLeftPositionsPx[0] ?? 0) +
      (adjustedLeftPositionsPx[adjustedLeftPositionsPx.length - 1] ?? 0)) *
    0.5;
  return adjustedLeftPositionsPx.map((leftPx) => leftPx - rowCenterX);
}
