import { TableCompassWidgetSlot } from './table-compass-widget-slot.js';

/** Square compass HUD raster size (world placement scales from {@link COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION}). */
export const COMPASS_WIDGET_TEXTURE_SIZE_PX = 512;

/** Chamfer cut at each octagonal panel corner (texture pixels). */
export const COMPASS_WIDGET_CORNER_CUT_PX = 44;

export const COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION =
  COMPASS_WIDGET_CORNER_CUT_PX / COMPASS_WIDGET_TEXTURE_SIZE_PX;

export const COMPASS_WIDGET_TEXTURE_CENTER_PX = COMPASS_WIDGET_TEXTURE_SIZE_PX / 2;

export const COMPASS_WIDGET_PANEL_INSET_PX = 6;
export const COMPASS_WIDGET_PANEL_STROKE_WIDTH_PX = 2;

/** Vertical / horizontal crosshair extent from texture center. */
export const COMPASS_WIDGET_CROSSHAIR_INSET_FROM_CENTER_PX = 138;

export const COMPASS_WIDGET_ROUND_TITLE_FONT_WEIGHT = 700;
export const COMPASS_WIDGET_ROUND_TITLE_FONT_SIZE_PX = 40;
export const COMPASS_WIDGET_ROUND_TITLE_CENTER_Y_OFFSET_PX = -28;

export const COMPASS_WIDGET_WALL_COUNT_FONT_WEIGHT = 600;
export const COMPASS_WIDGET_WALL_COUNT_FONT_SIZE_PX = 24;
export const COMPASS_WIDGET_WALL_COUNT_CENTER_Y_OFFSET_PX = 16;

export const COMPASS_WIDGET_DICE_ROLL_FONT_WEIGHT = 600;
export const COMPASS_WIDGET_DICE_ROLL_FONT_SIZE_PX = 15;
export const COMPASS_WIDGET_DICE_ROLL_CENTER_Y_OFFSET_PX = 36;

export const COMPASS_WIDGET_RIICHI_STICK_WIDTH_PX = 34;
export const COMPASS_WIDGET_RIICHI_STICK_HEIGHT_PX = 10;
export const COMPASS_WIDGET_RIICHI_STICK_GAP_PX = 6;
export const COMPASS_WIDGET_RIICHI_STICK_CORNER_RADIUS_PX = 3;
export const COMPASS_WIDGET_RIICHI_STICK_CENTER_DOT_RADIUS_PX = 2.5;
export const COMPASS_WIDGET_RIICHI_STICK_ROW_TOP_Y_OFFSET_FROM_CENTER_PX = 46;

export const COMPASS_WIDGET_SEAT_BADGE_SIZE_PX = 52;
export const COMPASS_WIDGET_SEAT_BADGE_CORNER_RADIUS_PX = 8;
/** Seat wind badge center offset along slot axis (bottom / top / left / right). */
export const COMPASS_WIDGET_SEAT_BADGE_OFFSET_FROM_CENTER_PX = 162;
/** Score label center offset along slot axis (between badge and panel center). */
export const COMPASS_WIDGET_SEAT_SCORE_OFFSET_FROM_CENTER_PX = 92;

export const COMPASS_WIDGET_SEAT_BADGE_FONT_WEIGHT = 800;
export const COMPASS_WIDGET_SEAT_BADGE_FONT_SIZE_PX = 28;
export const COMPASS_WIDGET_SEAT_BADGE_LETTER_Y_OFFSET_PX = 1;

export const COMPASS_WIDGET_DEALER_MARKER_RADIUS_PX = 5;
export const COMPASS_WIDGET_DEALER_MARKER_INSET_FROM_BADGE_CORNER_PX = 6;

export const COMPASS_WIDGET_SCORE_FONT_WEIGHT_SELF = 700;
export const COMPASS_WIDGET_SCORE_FONT_SIZE_SELF_PX = 30;
export const COMPASS_WIDGET_SCORE_FONT_WEIGHT_OPPONENT = 600;
export const COMPASS_WIDGET_SCORE_FONT_SIZE_OPPONENT_PX = 26;

export const COMPASS_WIDGET_RIICHI_LABEL_FONT_WEIGHT = 600;
export const COMPASS_WIDGET_RIICHI_LABEL_FONT_SIZE_PX = 14;
export const COMPASS_WIDGET_RIICHI_LABEL_Y_OFFSET_FROM_SCORE_PX = 22;

export type CompassWidgetSlotLayoutPx = {
  readonly badgeCenterX: number;
  readonly badgeCenterY: number;
  readonly scoreCenterX: number;
  readonly scoreCenterY: number;
};

export function getCompassWidgetSlotLayoutPx(
  slot: TableCompassWidgetSlot,
): CompassWidgetSlotLayoutPx {
  const center = COMPASS_WIDGET_TEXTURE_CENTER_PX;
  const badgeOffset = COMPASS_WIDGET_SEAT_BADGE_OFFSET_FROM_CENTER_PX;
  const scoreOffset = COMPASS_WIDGET_SEAT_SCORE_OFFSET_FROM_CENTER_PX;
  switch (slot) {
    case TableCompassWidgetSlot.Bottom:
      return {
        badgeCenterX: center,
        badgeCenterY: center + badgeOffset,
        scoreCenterX: center,
        scoreCenterY: center + scoreOffset,
      };
    case TableCompassWidgetSlot.Top:
      return {
        badgeCenterX: center,
        badgeCenterY: center - badgeOffset,
        scoreCenterX: center,
        scoreCenterY: center - scoreOffset,
      };
    case TableCompassWidgetSlot.Left:
      return {
        badgeCenterX: center - badgeOffset,
        badgeCenterY: center,
        scoreCenterX: center - scoreOffset,
        scoreCenterY: center,
      };
    case TableCompassWidgetSlot.Right:
      return {
        badgeCenterX: center + badgeOffset,
        badgeCenterY: center,
        scoreCenterX: center + scoreOffset,
        scoreCenterY: center,
      };
    default: {
      const exhaustive: never = slot;
      return exhaustive;
    }
  }
}
