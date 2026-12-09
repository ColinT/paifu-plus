import { Wind, getWindCompassLetter } from '@paifu/game-protocol';
import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import type { TableCompassWidgetModel } from './build-table-compass-widget-model.js';
import {
  COMPASS_WIDGET_CROSSHAIR_INSET_FROM_CENTER_PX,
  COMPASS_WIDGET_CORNER_CUT_PX,
  COMPASS_WIDGET_DEALER_MARKER_INSET_FROM_BADGE_CORNER_PX,
  COMPASS_WIDGET_DEALER_MARKER_RADIUS_PX,
  COMPASS_WIDGET_DICE_ROLL_CENTER_Y_OFFSET_PX,
  COMPASS_WIDGET_DICE_ROLL_FONT_SIZE_PX,
  COMPASS_WIDGET_DICE_ROLL_FONT_WEIGHT,
  COMPASS_WIDGET_PANEL_INSET_PX,
  COMPASS_WIDGET_PANEL_STROKE_WIDTH_PX,
  COMPASS_WIDGET_RIICHI_LABEL_FONT_SIZE_PX,
  COMPASS_WIDGET_RIICHI_LABEL_FONT_WEIGHT,
  COMPASS_WIDGET_RIICHI_LABEL_Y_OFFSET_FROM_SCORE_PX,
  COMPASS_WIDGET_RIICHI_STICK_CENTER_DOT_RADIUS_PX,
  COMPASS_WIDGET_RIICHI_STICK_CORNER_RADIUS_PX,
  COMPASS_WIDGET_RIICHI_STICK_GAP_PX,
  COMPASS_WIDGET_RIICHI_STICK_HEIGHT_PX,
  COMPASS_WIDGET_RIICHI_STICK_ROW_TOP_Y_OFFSET_FROM_CENTER_PX,
  COMPASS_WIDGET_RIICHI_STICK_WIDTH_PX,
  COMPASS_WIDGET_ROUND_TITLE_CENTER_Y_OFFSET_PX,
  COMPASS_WIDGET_ROUND_TITLE_FONT_SIZE_PX,
  COMPASS_WIDGET_ROUND_TITLE_FONT_WEIGHT,
  COMPASS_WIDGET_SCORE_FONT_SIZE_OPPONENT_PX,
  COMPASS_WIDGET_SCORE_FONT_SIZE_SELF_PX,
  COMPASS_WIDGET_SCORE_FONT_WEIGHT_OPPONENT,
  COMPASS_WIDGET_SCORE_FONT_WEIGHT_SELF,
  COMPASS_WIDGET_SEAT_BADGE_CORNER_RADIUS_PX,
  COMPASS_WIDGET_SEAT_BADGE_FONT_SIZE_PX,
  COMPASS_WIDGET_SEAT_BADGE_FONT_WEIGHT,
  COMPASS_WIDGET_SEAT_BADGE_LETTER_Y_OFFSET_PX,
  COMPASS_WIDGET_SEAT_BADGE_SIZE_PX,
  COMPASS_WIDGET_TEXTURE_CENTER_PX,
  COMPASS_WIDGET_TEXTURE_SIZE_PX,
  COMPASS_WIDGET_WALL_COUNT_CENTER_Y_OFFSET_PX,
  COMPASS_WIDGET_WALL_COUNT_FONT_SIZE_PX,
  COMPASS_WIDGET_WALL_COUNT_FONT_WEIGHT,
  getCompassWidgetSlotLayoutPx,
  type CompassWidgetSlotLayoutPx,
} from './compass-widget-texture-dimensions.js';
import { TableCompassWidgetSlot } from './table-compass-widget-slot.js';
import type { TableDiceRoll } from './table-view-model.js';

const COMPASS_WIDGET_PANEL_FILL = '#16181e';
const COMPASS_WIDGET_PANEL_STROKE = 'rgba(255, 255, 255, 0.14)';
const COMPASS_WIDGET_ROUND_TITLE_COLOR = '#5aa2e8';
const COMPASS_WIDGET_WALL_COUNT_COLOR = '#5aa2e8';
const COMPASS_WIDGET_DICE_ROLL_COLOR = '#ece2cc';
const COMPASS_WIDGET_SCORE_COLOR_SELF = '#e8c862';
const COMPASS_WIDGET_SCORE_COLOR_OPPONENT = '#ece2cc';
const COMPASS_WIDGET_FONT_FAMILY = 'system-ui, Segoe UI, sans-serif';

const WIND_BADGE_FILL_COLOR: Readonly<Record<Wind, string>> = {
  [Wind.East]: '#3cb86a',
  [Wind.South]: '#4580d4',
  [Wind.West]: '#f0ebe3',
  [Wind.North]: '#d84a4a',
};

const WIND_BADGE_TEXT_COLOR: Readonly<Record<Wind, string>> = {
  [Wind.East]: '#ffffff',
  [Wind.South]: '#ffffff',
  [Wind.West]: '#1e2228',
  [Wind.North]: '#ffffff',
};

export function createCompassWidgetTexture(
  graphicsDevice: GraphicsDevice,
  widget: TableCompassWidgetModel,
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = COMPASS_WIDGET_TEXTURE_SIZE_PX;
  canvas.height = COMPASS_WIDGET_TEXTURE_SIZE_PX;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for compass widget textures');
  }

  drawCompassWidgetPanel(context);
  drawCompassWidgetCenter(context, widget.roundTitle, widget.wallRemaining);
  drawCompassWidgetDiceRoll(context, widget.diceRoll);
  drawCompassWidgetRiichiSticks(context, widget.riichiSticks);

  for (const slot of [
    TableCompassWidgetSlot.Bottom,
    TableCompassWidgetSlot.Right,
    TableCompassWidgetSlot.Top,
    TableCompassWidgetSlot.Left,
  ]) {
    const seatSlot = widget.slots[slot];
    const layout = getCompassWidgetSlotLayoutPx(slot);
    drawCompassWidgetSeatSlot(context, layout, seatSlot);
  }

  const texture = new Texture(graphicsDevice, {
    width: COMPASS_WIDGET_TEXTURE_SIZE_PX,
    height: COMPASS_WIDGET_TEXTURE_SIZE_PX,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  return texture;
}

function drawCompassWidgetPanel(context: CanvasRenderingContext2D): void {
  const center = COMPASS_WIDGET_TEXTURE_CENTER_PX;
  const cut = COMPASS_WIDGET_CORNER_CUT_PX;
  const inset = COMPASS_WIDGET_PANEL_INSET_PX;
  const size = COMPASS_WIDGET_TEXTURE_SIZE_PX;
  context.beginPath();
  context.moveTo(cut, inset);
  context.lineTo(size - cut, inset);
  context.lineTo(size - inset, cut);
  context.lineTo(size - inset, size - cut);
  context.lineTo(size - cut, size - inset);
  context.lineTo(cut, size - inset);
  context.lineTo(inset, size - cut);
  context.lineTo(inset, cut);
  context.closePath();
  context.fillStyle = COMPASS_WIDGET_PANEL_FILL;
  context.fill();
  context.strokeStyle = COMPASS_WIDGET_PANEL_STROKE;
  context.lineWidth = COMPASS_WIDGET_PANEL_STROKE_WIDTH_PX;
  context.stroke();

  const crosshairNear = center - COMPASS_WIDGET_CROSSHAIR_INSET_FROM_CENTER_PX;
  const crosshairFar = center + COMPASS_WIDGET_CROSSHAIR_INSET_FROM_CENTER_PX;
  context.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  context.beginPath();
  context.moveTo(center, crosshairNear);
  context.lineTo(center, crosshairFar);
  context.moveTo(crosshairNear, center);
  context.lineTo(crosshairFar, center);
  context.stroke();
}

function drawCompassWidgetCenter(
  context: CanvasRenderingContext2D,
  roundTitle: string,
  wallRemaining: number,
): void {
  const center = COMPASS_WIDGET_TEXTURE_CENTER_PX;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = COMPASS_WIDGET_ROUND_TITLE_COLOR;
  context.font = `${COMPASS_WIDGET_ROUND_TITLE_FONT_WEIGHT} ${COMPASS_WIDGET_ROUND_TITLE_FONT_SIZE_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillText(roundTitle, center, center + COMPASS_WIDGET_ROUND_TITLE_CENTER_Y_OFFSET_PX);
  context.font = `${COMPASS_WIDGET_WALL_COUNT_FONT_WEIGHT} ${COMPASS_WIDGET_WALL_COUNT_FONT_SIZE_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillStyle = COMPASS_WIDGET_WALL_COUNT_COLOR;
  context.fillText(
    `× ${wallRemaining}`,
    center,
    center + COMPASS_WIDGET_WALL_COUNT_CENTER_Y_OFFSET_PX,
  );
}

function drawCompassWidgetDiceRoll(
  context: CanvasRenderingContext2D,
  diceRoll: TableDiceRoll,
): void {
  const center = COMPASS_WIDGET_TEXTURE_CENTER_PX;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = COMPASS_WIDGET_DICE_ROLL_COLOR;
  context.font = `${COMPASS_WIDGET_DICE_ROLL_FONT_WEIGHT} ${COMPASS_WIDGET_DICE_ROLL_FONT_SIZE_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillText(
    `⚅ ${diceRoll.values.join(' + ')} = ${diceRoll.total}`,
    center,
    center + COMPASS_WIDGET_DICE_ROLL_CENTER_Y_OFFSET_PX,
  );
}

function drawCompassWidgetRiichiSticks(
  context: CanvasRenderingContext2D,
  riichiSticks: number,
): void {
  if (riichiSticks <= 0) {
    return;
  }
  const stickWidth = COMPASS_WIDGET_RIICHI_STICK_WIDTH_PX;
  const stickHeight = COMPASS_WIDGET_RIICHI_STICK_HEIGHT_PX;
  const gap = COMPASS_WIDGET_RIICHI_STICK_GAP_PX;
  const totalWidth = riichiSticks * stickWidth + (riichiSticks - 1) * gap;
  const center = COMPASS_WIDGET_TEXTURE_CENTER_PX;
  let stickLeft = center - totalWidth / 2;
  const stickTop = center + COMPASS_WIDGET_RIICHI_STICK_ROW_TOP_Y_OFFSET_FROM_CENTER_PX;
  for (let stickIndex = 0; stickIndex < riichiSticks; stickIndex += 1) {
    context.fillStyle = '#f4f0e6';
    context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(
      stickLeft,
      stickTop,
      stickWidth,
      stickHeight,
      COMPASS_WIDGET_RIICHI_STICK_CORNER_RADIUS_PX,
    );
    context.fill();
    context.stroke();
    context.fillStyle = '#c94848';
    context.beginPath();
    context.arc(
      stickLeft + stickWidth / 2,
      stickTop + stickHeight / 2,
      COMPASS_WIDGET_RIICHI_STICK_CENTER_DOT_RADIUS_PX,
      0,
      Math.PI * 2,
    );
    context.fill();
    stickLeft += stickWidth + gap;
  }
}

function drawCompassWidgetSeatSlot(
  context: CanvasRenderingContext2D,
  layout: CompassWidgetSlotLayoutPx,
  seatSlot: TableCompassWidgetModel['slots'][TableCompassWidgetSlot],
): void {
  const windLetter = getWindCompassLetter(seatSlot.seatWind);
  const badgeSize = COMPASS_WIDGET_SEAT_BADGE_SIZE_PX;
  const badgeLeft = layout.badgeCenterX - badgeSize / 2;
  const badgeTop = layout.badgeCenterY - badgeSize / 2;
  context.fillStyle = WIND_BADGE_FILL_COLOR[seatSlot.seatWind];
  context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  context.lineWidth = 1;
  context.beginPath();
  context.roundRect(
    badgeLeft,
    badgeTop,
    badgeSize,
    badgeSize,
    COMPASS_WIDGET_SEAT_BADGE_CORNER_RADIUS_PX,
  );
  context.fill();
  context.stroke();
  context.fillStyle = WIND_BADGE_TEXT_COLOR[seatSlot.seatWind];
  context.font = `${COMPASS_WIDGET_SEAT_BADGE_FONT_WEIGHT} ${COMPASS_WIDGET_SEAT_BADGE_FONT_SIZE_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(
    windLetter,
    layout.badgeCenterX,
    layout.badgeCenterY + COMPASS_WIDGET_SEAT_BADGE_LETTER_Y_OFFSET_PX,
  );

  if (seatSlot.isDealer) {
    const cornerInset = COMPASS_WIDGET_DEALER_MARKER_INSET_FROM_BADGE_CORNER_PX;
    context.fillStyle = '#e5c15c';
    context.beginPath();
    context.arc(
      layout.badgeCenterX + badgeSize / 2 - cornerInset,
      layout.badgeCenterY - badgeSize / 2 + cornerInset,
      COMPASS_WIDGET_DEALER_MARKER_RADIUS_PX,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  const scoreText = seatSlot.isOccupied ? String(seatSlot.score) : '—';
  context.fillStyle = seatSlot.isSelf
    ? COMPASS_WIDGET_SCORE_COLOR_SELF
    : COMPASS_WIDGET_SCORE_COLOR_OPPONENT;
  context.font = seatSlot.isSelf
    ? `${COMPASS_WIDGET_SCORE_FONT_WEIGHT_SELF} ${COMPASS_WIDGET_SCORE_FONT_SIZE_SELF_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`
    : `${COMPASS_WIDGET_SCORE_FONT_WEIGHT_OPPONENT} ${COMPASS_WIDGET_SCORE_FONT_SIZE_OPPONENT_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillText(scoreText, layout.scoreCenterX, layout.scoreCenterY);

  if (seatSlot.isRiichi) {
    context.fillStyle = '#f4f0e6';
    context.font = `${COMPASS_WIDGET_RIICHI_LABEL_FONT_WEIGHT} ${COMPASS_WIDGET_RIICHI_LABEL_FONT_SIZE_PX}px ${COMPASS_WIDGET_FONT_FAMILY}`;
    context.fillText(
      'Riichi',
      layout.scoreCenterX,
      layout.scoreCenterY + COMPASS_WIDGET_RIICHI_LABEL_Y_OFFSET_FROM_SCORE_PX,
    );
  }
}
