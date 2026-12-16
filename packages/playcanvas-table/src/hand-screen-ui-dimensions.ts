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

function getHandUiLayoutRowSlotCenterOffsetsPx(
  layoutSlotCount: number,
  isTsumoGapBeforeLastSlot: boolean,
): readonly number[] {
  const offsetsFromSlotZero: number[] = [];
  let currentX = 0;
  for (let index = 0; index < layoutSlotCount; index += 1) {
    offsetsFromSlotZero.push(currentX);
    if (index >= layoutSlotCount - 1) {
      break;
    }
    currentX += HAND_UI_SLOT_WIDTH_PX;
    if (isTsumoGapBeforeLastSlot && index === layoutSlotCount - 2) {
      currentX += HAND_UI_TSUMO_GAP_PX;
    }
  }
  return offsetsFromSlotZero;
}

/**
 * Slot 0 center for a full ruleset hand row — same player-left anchor as master’s centered layout
 * before per-tile tsumo half-gap nudges (screen row centered at 0).
 */
export function getHandUiRowSlotZeroCenterPx(normalHandSize: number): number {
  const offsetsFromSlotZero = getHandUiLayoutRowSlotCenterOffsetsPx(normalHandSize, true);
  const firstOffsetPx = offsetsFromSlotZero[0] ?? 0;
  const lastOffsetPx = offsetsFromSlotZero[offsetsFromSlotZero.length - 1] ?? 0;
  const rowCenterX = (firstOffsetPx + lastOffsetPx) * 0.5;
  return firstOffsetPx - rowCenterX;
}

/** Slot 0 stays at {@link getHandUiRowSlotZeroCenterPx}; the row grows toward player-right. */
export function getHandUiSlotCenterPositionsPx(
  handTiles: readonly TableHandTile[],
  normalHandSize: number,
): readonly number[] {
  if (handTiles.length === 0) {
    return [];
  }
  const hasTsumoGapInHand =
    handTiles.length > 1 &&
    handTiles[handTiles.length - 1]?.slotKind === HandTileSlotKind.Tsumo;
  const offsetsFromSlotZero = getHandUiLayoutRowSlotCenterOffsetsPx(
    handTiles.length,
    hasTsumoGapInHand,
  );
  const slotZeroCenterPx = getHandUiRowSlotZeroCenterPx(normalHandSize);
  return offsetsFromSlotZero.map((offsetPx) => slotZeroCenterPx + offsetPx);
}
