import { Vec3 } from 'playcanvas';
import {
  SCREEN_UI_BUTTON_GAP_PX,
  SCREEN_UI_BUTTON_HEIGHT_PX,
  SCREEN_UI_BUTTON_MIN_WIDTH_PX,
} from '../screen-ui/screen-ui-dimensions.js';
import { TABLE_CLAIM_PASS_BUTTON_WIDTH_PX } from './table-claim-action-style.js';
import {
  TableActionButtonPresentationKind,
  type TableActionButtonViewModel,
} from './table-action-view-model.js';
import {
  getTableMeldPreviewButtonHeightPx,
  getTableMeldPreviewButtonWidthPx,
} from './get-table-meld-preview-button-width-px.js';

/** Bottom inset for the lowest action bar (screen reference space). */
export const TABLE_ACTION_BAR_BOTTOM_INSET_PX = 144;

export function getTableActionBarCenterY(rowIndexFromBottom: number): number {
  return (
    TABLE_ACTION_BAR_BOTTOM_INSET_PX +
    rowIndexFromBottom * (SCREEN_UI_BUTTON_HEIGHT_PX + SCREEN_UI_BUTTON_GAP_PX)
  );
}

export function getTableActionButtonPosition(
  rowIndexFromBottom: number,
  buttonIndex: number,
  buttonCount: number,
): Vec3 {
  const span =
    buttonCount * SCREEN_UI_BUTTON_MIN_WIDTH_PX +
    Math.max(0, buttonCount - 1) * SCREEN_UI_BUTTON_GAP_PX;
  const startX = -span / 2 + SCREEN_UI_BUTTON_MIN_WIDTH_PX / 2;
  const x = startX + buttonIndex * (SCREEN_UI_BUTTON_MIN_WIDTH_PX + SCREEN_UI_BUTTON_GAP_PX);
  const y = getTableActionBarCenterY(rowIndexFromBottom);
  return new Vec3(x, y, 0);
}

export function getTableActionButtonHeightPx(button: TableActionButtonViewModel): number {
  switch (button.presentationKind) {
    case TableActionButtonPresentationKind.MeldPreview:
    case TableActionButtonPresentationKind.Pass:
      return getTableMeldPreviewButtonHeightPx();
    case TableActionButtonPresentationKind.Text:
      return getTableMeldPreviewButtonHeightPx();
    default: {
      const exhaustive: never = button;
      return exhaustive;
    }
  }
}

export function getTableActionButtonWidthPx(button: TableActionButtonViewModel): number {
  switch (button.presentationKind) {
    case TableActionButtonPresentationKind.MeldPreview:
      return getTableMeldPreviewButtonWidthPx(button.meldPreviewSlots);
    case TableActionButtonPresentationKind.Pass:
      return TABLE_CLAIM_PASS_BUTTON_WIDTH_PX;
    case TableActionButtonPresentationKind.Text:
      return SCREEN_UI_BUTTON_MIN_WIDTH_PX;
    default: {
      const exhaustive: never = button;
      return exhaustive;
    }
  }
}

export function getTableActionButtonPositionsForBar(
  buttons: readonly TableActionButtonViewModel[],
  rowIndexFromBottom: number,
): readonly Vec3[] {
  const gapPx = SCREEN_UI_BUTTON_GAP_PX;
  const widths = buttons.map((button) => getTableActionButtonWidthPx(button));
  const heights = buttons.map((button) => getTableActionButtonHeightPx(button));
  const maxBarHeightPx = heights.reduce(
    (maxHeight, height) => Math.max(maxHeight, height),
    SCREEN_UI_BUTTON_HEIGHT_PX,
  );
  const totalWidth =
    widths.reduce((sum, width) => sum + width, 0) + Math.max(0, buttons.length - 1) * gapPx;
  let cursorX = -totalWidth / 2;
  const barBottomY = getTableActionBarCenterY(rowIndexFromBottom);
  const positions: Vec3[] = [];
  for (let index = 0; index < buttons.length; index += 1) {
    const widthPx = widths[index]!;
    const buttonHeightPx = heights[index]!;
    const bottomY = barBottomY + (maxBarHeightPx - buttonHeightPx) / 2;
    cursorX += widthPx / 2;
    positions.push(new Vec3(cursorX, bottomY, 0));
    cursorX += widthPx / 2 + gapPx;
  }
  return positions;
}
