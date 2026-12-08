import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import { applyTileFaceTextureSampling } from './apply-tile-face-texture-sampling.js';
import {
  TILE_LABEL_BORDER_COLOR,
  TILE_LABEL_BORDER_INSET_PX,
  TILE_LABEL_BORDER_WIDTH_PX,
  TILE_LABEL_FACE_FILL_COLOR,
  TILE_LABEL_FONT_FAMILY,
  TILE_LABEL_FONT_SIZE_LONG_PX,
  TILE_LABEL_FONT_SIZE_MEDIUM_PX,
  TILE_LABEL_FONT_SIZE_SHORT_PX,
  TILE_LABEL_FONT_WEIGHT,
  TILE_LABEL_LINE_LEADING_PX,
  TILE_LABEL_LONG_FONT_MIN_LABEL_LENGTH,
  TILE_LABEL_MAX_WORDS_ON_ONE_LINE,
  TILE_LABEL_MEDIUM_FONT_MIN_LABEL_LENGTH,
  TILE_LABEL_TEXT_COLOR,
  TILE_LABEL_TEXTURE_HEIGHT_PX,
  TILE_LABEL_TEXTURE_WIDTH_PX,
} from './tile-label-texture-dimensions.js';

function drawLabelLines(
  context: CanvasRenderingContext2D,
  lines: readonly string[],
  fontSize: number,
): void {
  const lineHeight = fontSize + TILE_LABEL_LINE_LEADING_PX;
  const totalHeight = (lines.length - 1) * lineHeight;
  let lineY = TILE_LABEL_TEXTURE_HEIGHT_PX / 2 - totalHeight / 2;
  context.font = `${TILE_LABEL_FONT_WEIGHT} ${fontSize}px ${TILE_LABEL_FONT_FAMILY}`;
  for (const line of lines) {
    context.fillText(line, TILE_LABEL_TEXTURE_WIDTH_PX / 2, lineY);
    lineY += lineHeight;
  }
}

function getLabelLines(label: string): string[] {
  const words = label.split(' ');
  if (words.length <= TILE_LABEL_MAX_WORDS_ON_ONE_LINE) {
    return [label];
  }
  const midpoint = Math.ceil(words.length / 2);
  return [words.slice(0, midpoint).join(' '), words.slice(midpoint).join(' ')];
}

function getFontSizeForLabel(label: string): number {
  if (label.length >= TILE_LABEL_LONG_FONT_MIN_LABEL_LENGTH) {
    return TILE_LABEL_FONT_SIZE_LONG_PX;
  }
  if (label.length >= TILE_LABEL_MEDIUM_FONT_MIN_LABEL_LENGTH) {
    return TILE_LABEL_FONT_SIZE_MEDIUM_PX;
  }
  return TILE_LABEL_FONT_SIZE_SHORT_PX;
}

export function createTileLabelTexture(graphicsDevice: GraphicsDevice, label: string): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = TILE_LABEL_TEXTURE_WIDTH_PX;
  canvas.height = TILE_LABEL_TEXTURE_HEIGHT_PX;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for tile label textures');
  }

  const borderInset = TILE_LABEL_BORDER_INSET_PX;
  const innerWidth = TILE_LABEL_TEXTURE_WIDTH_PX - borderInset * 2;
  const innerHeight = TILE_LABEL_TEXTURE_HEIGHT_PX - borderInset * 2;

  context.fillStyle = TILE_LABEL_FACE_FILL_COLOR;
  context.fillRect(0, 0, TILE_LABEL_TEXTURE_WIDTH_PX, TILE_LABEL_TEXTURE_HEIGHT_PX);
  context.strokeStyle = TILE_LABEL_BORDER_COLOR;
  context.lineWidth = TILE_LABEL_BORDER_WIDTH_PX;
  context.strokeRect(borderInset, borderInset, innerWidth, innerHeight);
  context.fillStyle = TILE_LABEL_TEXT_COLOR;
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  const fontSize = getFontSizeForLabel(label);
  drawLabelLines(context, getLabelLines(label), fontSize);

  const texture = new Texture(graphicsDevice, {
    width: TILE_LABEL_TEXTURE_WIDTH_PX,
    height: TILE_LABEL_TEXTURE_HEIGHT_PX,
    format: PIXELFORMAT_RGBA8,
    mipmaps: true,
  });
  applyTileFaceTextureSampling(texture, graphicsDevice);
  texture.setSource(canvas);
  return texture;
}
