import {
  TableMeldPreviewSlotKind,
  type TableMeldPreviewSlotViewModel,
} from './table-action-view-model.js';
import {
  TABLE_MELD_PREVIEW_BUTTON_PADDING_PX,
  TABLE_MELD_PREVIEW_TILE_HEIGHT_PX,
  TABLE_MELD_PREVIEW_TILE_WIDTH_PX,
} from './table-meld-preview-dimensions.js';

export function getTableMeldPreviewSlotWidthPx(slot: TableMeldPreviewSlotViewModel): number {
  if (slot.kind === TableMeldPreviewSlotKind.CalledWithAdded) {
    return TABLE_MELD_PREVIEW_TILE_HEIGHT_PX;
  }
  const tile = slot.tile;
  return tile.isCalledTile ? TABLE_MELD_PREVIEW_TILE_HEIGHT_PX : TABLE_MELD_PREVIEW_TILE_WIDTH_PX;
}

export function getTableMeldPreviewButtonWidthPx(
  meldPreviewSlots: readonly TableMeldPreviewSlotViewModel[],
): number {
  let tilesWidth = 0;
  for (const slot of meldPreviewSlots) {
    tilesWidth += getTableMeldPreviewSlotWidthPx(slot);
  }
  return tilesWidth + TABLE_MELD_PREVIEW_BUTTON_PADDING_PX * 2;
}

export function getTableMeldPreviewButtonHeightPx(): number {
  return TABLE_MELD_PREVIEW_TILE_HEIGHT_PX + TABLE_MELD_PREVIEW_BUTTON_PADDING_PX * 2;
}

export function getTableMeldPreviewSlotsRowWidthPx(
  meldPreviewSlots: readonly TableMeldPreviewSlotViewModel[],
): number {
  let widthPx = 0;
  for (const slot of meldPreviewSlots) {
    widthPx += getTableMeldPreviewSlotWidthPx(slot);
  }
  return widthPx;
}
