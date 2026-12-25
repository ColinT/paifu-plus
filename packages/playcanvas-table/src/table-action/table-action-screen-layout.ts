import { Vec3 } from 'playcanvas';
import {
  SCREEN_UI_BUTTON_GAP_PX,
  SCREEN_UI_BUTTON_HEIGHT_PX,
  SCREEN_UI_BUTTON_MIN_WIDTH_PX,
} from '../screen-ui/screen-ui-dimensions.js';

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
