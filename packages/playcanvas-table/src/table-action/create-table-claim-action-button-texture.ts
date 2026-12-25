import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import { setTileFaceTextureSampling } from '../set-tile-face-texture-sampling.js';
import {
  SCREEN_UI_BUTTON_FONT_WEIGHT,
  SCREEN_UI_FONT_FAMILY,
} from '../screen-ui/screen-ui-dimensions.js';
import {
  TABLE_CLAIM_ACTION_BACKGROUND_RGBA,
  TABLE_CLAIM_ACTION_FOREGROUND_HEX,
  TABLE_CLAIM_PASS_ICON_COLOR_HEX,
  TABLE_CLAIM_PASS_ICON_SIZE_PX,
  TABLE_CLAIM_TEXT_BUTTON_HORIZONTAL_PADDING_PX,
} from './table-claim-action-style.js';

function createTextureFromCanvas(
  graphicsDevice: GraphicsDevice,
  canvas: HTMLCanvasElement,
): Texture {
  const texture = new Texture(graphicsDevice, {
    width: canvas.width,
    height: canvas.height,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  setTileFaceTextureSampling(texture, graphicsDevice);
  return texture;
}

export function createTableClaimActionPassButtonTexture(
  graphicsDevice: GraphicsDevice,
  widthPx: number,
  heightPx: number,
  backgroundRgba: string,
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for claim pass button textures');
  }
  context.fillStyle = backgroundRgba;
  context.fillRect(0, 0, widthPx, heightPx);

  const iconSizePx = TABLE_CLAIM_PASS_ICON_SIZE_PX;
  const centerX = widthPx / 2;
  const centerY = heightPx / 2;
  const radius = iconSizePx / 2;
  context.strokeStyle = TABLE_CLAIM_PASS_ICON_COLOR_HEX;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(centerX, centerY, radius - 1, 0, Math.PI * 2);
  context.stroke();
  const diagonalHalf = radius * 0.85;
  context.beginPath();
  context.moveTo(centerX - diagonalHalf, centerY + diagonalHalf);
  context.lineTo(centerX + diagonalHalf, centerY - diagonalHalf);
  context.stroke();

  return createTextureFromCanvas(graphicsDevice, canvas);
}

export function createTableClaimActionLabelButtonTexture(
  graphicsDevice: GraphicsDevice,
  label: string,
  heightPx: number,
  backgroundRgba: string,
  maxWidthPx: number,
): { readonly texture: Texture; readonly widthPx: number; readonly heightPx: number } {
  const canvas = document.createElement('canvas');
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for claim label button textures');
  }
  const fontSize = 18;
  context.font = `${SCREEN_UI_BUTTON_FONT_WEIGHT} ${fontSize}px ${SCREEN_UI_FONT_FAMILY}`;
  const measuredWidth =
    Math.ceil(context.measureText(label).width) + TABLE_CLAIM_TEXT_BUTTON_HORIZONTAL_PADDING_PX * 2;
  const widthPx = Math.min(maxWidthPx, Math.max(48, measuredWidth));
  canvas.width = widthPx;

  context.font = `${SCREEN_UI_BUTTON_FONT_WEIGHT} ${fontSize}px ${SCREEN_UI_FONT_FAMILY}`;
  context.fillStyle = backgroundRgba;
  context.fillRect(0, 0, widthPx, heightPx);
  context.fillStyle = TABLE_CLAIM_ACTION_FOREGROUND_HEX;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label, widthPx / 2, heightPx / 2);

  return {
    texture: createTextureFromCanvas(graphicsDevice, canvas),
    widthPx,
    heightPx,
  };
}

export function createTableClaimActionSolidButtonTexture(
  graphicsDevice: GraphicsDevice,
  widthPx: number,
  heightPx: number,
  backgroundRgba: string,
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for claim solid button textures');
  }
  context.fillStyle = backgroundRgba;
  context.fillRect(0, 0, widthPx, heightPx);
  return createTextureFromCanvas(graphicsDevice, canvas);
}
