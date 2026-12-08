import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import {
  RIICHI_TILE_FACE_HEIGHT_MM,
  RIICHI_TILE_FACE_WIDTH_MM,
} from './riichi-tile-product-dimensions.js';

const LABEL_CANVAS_WIDTH = 210;
const LABEL_CANVAS_HEIGHT = Math.round(
  (LABEL_CANVAS_WIDTH * RIICHI_TILE_FACE_HEIGHT_MM) / RIICHI_TILE_FACE_WIDTH_MM,
);

function drawLabelLines(
  context: CanvasRenderingContext2D,
  lines: readonly string[],
  fontSize: number,
): void {
  const lineHeight = fontSize + 6;
  const totalHeight = (lines.length - 1) * lineHeight;
  let lineY = LABEL_CANVAS_HEIGHT / 2 - totalHeight / 2;
  context.font = `600 ${fontSize}px system-ui, "Segoe UI", sans-serif`;
  for (const line of lines) {
    context.fillText(line, LABEL_CANVAS_WIDTH / 2, lineY);
    lineY += lineHeight;
  }
}

function getLabelLines(label: string): string[] {
  const words = label.split(' ');
  if (words.length <= 2) {
    return [label];
  }
  const midpoint = Math.ceil(words.length / 2);
  return [words.slice(0, midpoint).join(' '), words.slice(midpoint).join(' ')];
}

function getFontSizeForLabel(label: string): number {
  if (label.length > 14) {
    return 26;
  }
  if (label.length > 10) {
    return 32;
  }
  return 38;
}

export function createTileLabelTexture(graphicsDevice: GraphicsDevice, label: string): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL_CANVAS_WIDTH;
  canvas.height = LABEL_CANVAS_HEIGHT;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for tile label textures');
  }

  context.fillStyle = '#f5f1e8';
  context.fillRect(0, 0, LABEL_CANVAS_WIDTH, LABEL_CANVAS_HEIGHT);
  context.strokeStyle = '#6a655c';
  context.lineWidth = 4;
  context.strokeRect(8, 8, LABEL_CANVAS_WIDTH - 16, LABEL_CANVAS_HEIGHT - 16);
  context.fillStyle = '#1a1a22';
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  const fontSize = getFontSizeForLabel(label);
  drawLabelLines(context, getLabelLines(label), fontSize);

  const texture = new Texture(graphicsDevice, {
    width: LABEL_CANVAS_WIDTH,
    height: LABEL_CANVAS_HEIGHT,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  return texture;
}
