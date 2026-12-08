import { Wind, getWindCompassLetter } from '@paifu/game-protocol';
import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import type { TableCompassWidgetModel } from './build-table-compass-widget-model.js';
import { TableCompassWidgetSlot } from './table-compass-widget-slot.js';

const COMPASS_WIDGET_TEXTURE_SIZE_PX = 512;
const COMPASS_WIDGET_CORNER_CUT_PX = 44;
const COMPASS_WIDGET_PANEL_FILL = '#181a1f';
const COMPASS_WIDGET_PANEL_STROKE = 'rgba(255, 255, 255, 0.12)';
const COMPASS_WIDGET_ROUND_TITLE_COLOR = '#4f93d8';
const COMPASS_WIDGET_WALL_COUNT_COLOR = '#4f93d8';
const COMPASS_WIDGET_SCORE_COLOR_SELF = '#e5c15c';
const COMPASS_WIDGET_SCORE_COLOR_OPPONENT = '#d6cbb0';
const COMPASS_WIDGET_FONT_FAMILY = 'system-ui, Segoe UI, sans-serif';

const WIND_BADGE_FILL_COLOR: Readonly<Record<Wind, string>> = {
  [Wind.East]: '#3aa862',
  [Wind.South]: '#3b73c4',
  [Wind.West]: '#ece7df',
  [Wind.North]: '#c94848',
};

const WIND_BADGE_TEXT_COLOR: Readonly<Record<Wind, string>> = {
  [Wind.East]: '#ffffff',
  [Wind.South]: '#ffffff',
  [Wind.West]: '#1e2228',
  [Wind.North]: '#ffffff',
};

type SlotLayout = {
  readonly badgeCenterX: number;
  readonly badgeCenterY: number;
  readonly scoreCenterX: number;
  readonly scoreCenterY: number;
};

const SLOT_LAYOUT: Readonly<Record<TableCompassWidgetSlot, SlotLayout>> = {
  [TableCompassWidgetSlot.Bottom]: {
    badgeCenterX: 256,
    badgeCenterY: 418,
    scoreCenterX: 256,
    scoreCenterY: 348,
  },
  [TableCompassWidgetSlot.Top]: {
    badgeCenterX: 256,
    badgeCenterY: 94,
    scoreCenterX: 256,
    scoreCenterY: 164,
  },
  [TableCompassWidgetSlot.Left]: {
    badgeCenterX: 94,
    badgeCenterY: 256,
    scoreCenterX: 164,
    scoreCenterY: 256,
  },
  [TableCompassWidgetSlot.Right]: {
    badgeCenterX: 418,
    badgeCenterY: 256,
    scoreCenterX: 348,
    scoreCenterY: 256,
  },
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
  drawCompassWidgetRiichiSticks(context, widget.riichiSticks);

  for (const slot of [
    TableCompassWidgetSlot.Bottom,
    TableCompassWidgetSlot.Right,
    TableCompassWidgetSlot.Top,
    TableCompassWidgetSlot.Left,
  ]) {
    const seatSlot = widget.slots[slot];
    const layout = SLOT_LAYOUT[slot];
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
  const halfSize = COMPASS_WIDGET_TEXTURE_SIZE_PX / 2;
  const cut = COMPASS_WIDGET_CORNER_CUT_PX;
  const extent = halfSize - 6;
  context.beginPath();
  context.moveTo(cut, 6);
  context.lineTo(COMPASS_WIDGET_TEXTURE_SIZE_PX - cut, 6);
  context.lineTo(COMPASS_WIDGET_TEXTURE_SIZE_PX - 6, cut);
  context.lineTo(COMPASS_WIDGET_TEXTURE_SIZE_PX - 6, COMPASS_WIDGET_TEXTURE_SIZE_PX - cut);
  context.lineTo(COMPASS_WIDGET_TEXTURE_SIZE_PX - cut, COMPASS_WIDGET_TEXTURE_SIZE_PX - 6);
  context.lineTo(cut, COMPASS_WIDGET_TEXTURE_SIZE_PX - 6);
  context.lineTo(6, COMPASS_WIDGET_TEXTURE_SIZE_PX - cut);
  context.lineTo(6, cut);
  context.closePath();
  context.fillStyle = COMPASS_WIDGET_PANEL_FILL;
  context.fill();
  context.strokeStyle = COMPASS_WIDGET_PANEL_STROKE;
  context.lineWidth = 2;
  context.stroke();

  context.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  context.beginPath();
  context.moveTo(halfSize, 118);
  context.lineTo(halfSize, 394);
  context.moveTo(118, halfSize);
  context.lineTo(394, halfSize);
  context.stroke();
}

function drawCompassWidgetCenter(
  context: CanvasRenderingContext2D,
  roundTitle: string,
  wallRemaining: number,
): void {
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = COMPASS_WIDGET_ROUND_TITLE_COLOR;
  context.font = `700 40px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillText(roundTitle, 256, 228);
  context.font = `600 24px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillStyle = COMPASS_WIDGET_WALL_COUNT_COLOR;
  context.fillText(`× ${wallRemaining}`, 256, 272);
}

function drawCompassWidgetRiichiSticks(
  context: CanvasRenderingContext2D,
  riichiSticks: number,
): void {
  if (riichiSticks <= 0) {
    return;
  }
  const stickWidth = 34;
  const stickHeight = 10;
  const gap = 6;
  const totalWidth = riichiSticks * stickWidth + (riichiSticks - 1) * gap;
  let stickLeft = 256 - totalWidth / 2;
  const stickTop = 302;
  for (let stickIndex = 0; stickIndex < riichiSticks; stickIndex += 1) {
    context.fillStyle = '#f4f0e6';
    context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(stickLeft, stickTop, stickWidth, stickHeight, 3);
    context.fill();
    context.stroke();
    context.fillStyle = '#c94848';
    context.beginPath();
    context.arc(stickLeft + stickWidth / 2, stickTop + stickHeight / 2, 2.5, 0, Math.PI * 2);
    context.fill();
    stickLeft += stickWidth + gap;
  }
}

function drawCompassWidgetSeatSlot(
  context: CanvasRenderingContext2D,
  layout: SlotLayout,
  seatSlot: TableCompassWidgetModel['slots'][TableCompassWidgetSlot],
): void {
  const windLetter = getWindCompassLetter(seatSlot.seatWind);
  const badgeSize = 52;
  const badgeLeft = layout.badgeCenterX - badgeSize / 2;
  const badgeTop = layout.badgeCenterY - badgeSize / 2;
  context.fillStyle = WIND_BADGE_FILL_COLOR[seatSlot.seatWind];
  context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  context.lineWidth = 1;
  context.beginPath();
  context.roundRect(badgeLeft, badgeTop, badgeSize, badgeSize, 8);
  context.fill();
  context.stroke();
  context.fillStyle = WIND_BADGE_TEXT_COLOR[seatSlot.seatWind];
  context.font = `800 28px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(windLetter, layout.badgeCenterX, layout.badgeCenterY + 1);

  if (seatSlot.isDealer) {
    context.fillStyle = '#e5c15c';
    context.beginPath();
    context.arc(
      layout.badgeCenterX + badgeSize / 2 - 6,
      layout.badgeCenterY - badgeSize / 2 + 6,
      5,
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
    ? `700 30px ${COMPASS_WIDGET_FONT_FAMILY}`
    : `600 26px ${COMPASS_WIDGET_FONT_FAMILY}`;
  context.fillText(scoreText, layout.scoreCenterX, layout.scoreCenterY);

  if (seatSlot.isRiichi) {
    context.fillStyle = '#f4f0e6';
    context.font = `600 14px ${COMPASS_WIDGET_FONT_FAMILY}`;
    context.fillText('Riichi', layout.scoreCenterX, layout.scoreCenterY + 22);
  }
}
