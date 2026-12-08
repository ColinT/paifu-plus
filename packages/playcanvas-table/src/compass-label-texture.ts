import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';

const COMPASS_LABEL_TEXTURE_WIDTH_PX = 320;
const COMPASS_LABEL_TEXTURE_HEIGHT_PX = 200;
const COMPASS_LABEL_FONT_FAMILY = 'system-ui, Segoe UI, sans-serif';
const COMPASS_LABEL_FONT_WEIGHT = '600';
const COMPASS_LABEL_FONT_SIZE_PX = 28;
const COMPASS_LABEL_LINE_HEIGHT_PX = 34;
const COMPASS_LABEL_PADDING_PX = 12;
const COMPASS_LABEL_FILL_COLOR = 'rgba(18, 22, 28, 0.82)';
const COMPASS_LABEL_BORDER_COLOR = 'rgba(255, 255, 255, 0.35)';
const COMPASS_LABEL_TEXT_COLOR = '#f4f2ea';

export function createCompassLabelTexture(
  graphicsDevice: GraphicsDevice,
  lines: readonly string[],
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = COMPASS_LABEL_TEXTURE_WIDTH_PX;
  canvas.height = COMPASS_LABEL_TEXTURE_HEIGHT_PX;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for compass label textures');
  }

  const innerWidth = COMPASS_LABEL_TEXTURE_WIDTH_PX - COMPASS_LABEL_PADDING_PX * 2;
  const innerHeight = COMPASS_LABEL_TEXTURE_HEIGHT_PX - COMPASS_LABEL_PADDING_PX * 2;
  context.fillStyle = COMPASS_LABEL_FILL_COLOR;
  context.fillRect(0, 0, COMPASS_LABEL_TEXTURE_WIDTH_PX, COMPASS_LABEL_TEXTURE_HEIGHT_PX);
  context.strokeStyle = COMPASS_LABEL_BORDER_COLOR;
  context.lineWidth = 2;
  context.strokeRect(COMPASS_LABEL_PADDING_PX, COMPASS_LABEL_PADDING_PX, innerWidth, innerHeight);

  context.fillStyle = COMPASS_LABEL_TEXT_COLOR;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `${COMPASS_LABEL_FONT_WEIGHT} ${COMPASS_LABEL_FONT_SIZE_PX}px ${COMPASS_LABEL_FONT_FAMILY}`;

  const totalTextHeight = (lines.length - 1) * COMPASS_LABEL_LINE_HEIGHT_PX;
  let lineY = COMPASS_LABEL_TEXTURE_HEIGHT_PX / 2 - totalTextHeight / 2;
  for (const line of lines) {
    context.fillText(line, COMPASS_LABEL_TEXTURE_WIDTH_PX / 2, lineY);
    lineY += COMPASS_LABEL_LINE_HEIGHT_PX;
  }

  const texture = new Texture(graphicsDevice, {
    width: COMPASS_LABEL_TEXTURE_WIDTH_PX,
    height: COMPASS_LABEL_TEXTURE_HEIGHT_PX,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  return texture;
}
