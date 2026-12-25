import { PIXELFORMAT_RGBA8, Texture, type GraphicsDevice } from 'playcanvas';
import { setTileFaceTextureSampling } from '../set-tile-face-texture-sampling.js';
import {
  SCREEN_UI_BODY_FONT_WEIGHT,
  SCREEN_UI_BUTTON_FONT_WEIGHT,
  SCREEN_UI_FONT_FAMILY,
  SCREEN_UI_LABEL_FONT_WEIGHT,
} from './screen-ui-dimensions.js';

export enum ScreenLabelTextureStyle {
  Title = 'title',
  Body = 'body',
  Button = 'button',
  Error = 'error',
  Muted = 'muted',
}

const SCREEN_LABEL_TEXTURE_HEIGHT_PX = 64;

export type ScreenLabelTextureOptions = {
  readonly label: string;
  readonly style: ScreenLabelTextureStyle;
  readonly maxWidthPx: number;
  readonly textColorHex: string;
  readonly backgroundColorHex?: string;
};

function getFontSizeForStyle(style: ScreenLabelTextureStyle): number {
  switch (style) {
    case ScreenLabelTextureStyle.Title:
      return 28;
    case ScreenLabelTextureStyle.Body:
    case ScreenLabelTextureStyle.Muted:
    case ScreenLabelTextureStyle.Error:
      return 20;
    case ScreenLabelTextureStyle.Button:
      return 18;
    default: {
      const exhaustive: never = style;
      return exhaustive;
    }
  }
}

function getFontWeightForStyle(style: ScreenLabelTextureStyle): string {
  switch (style) {
    case ScreenLabelTextureStyle.Title:
      return SCREEN_UI_LABEL_FONT_WEIGHT;
    case ScreenLabelTextureStyle.Button:
      return SCREEN_UI_BUTTON_FONT_WEIGHT;
    case ScreenLabelTextureStyle.Body:
    case ScreenLabelTextureStyle.Muted:
    case ScreenLabelTextureStyle.Error:
      return SCREEN_UI_BODY_FONT_WEIGHT;
    default: {
      const exhaustive: never = style;
      return exhaustive;
    }
  }
}

export function createScreenLabelTexture(
  graphicsDevice: GraphicsDevice,
  options: ScreenLabelTextureOptions,
): { readonly texture: Texture; readonly widthPx: number; readonly heightPx: number } {
  const canvas = document.createElement('canvas');
  const heightPx = SCREEN_LABEL_TEXTURE_HEIGHT_PX;
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('2d canvas context is required for screen label textures');
  }

  const fontSize = getFontSizeForStyle(options.style);
  const fontWeight = getFontWeightForStyle(options.style);
  context.font = `${fontWeight} ${fontSize}px ${SCREEN_UI_FONT_FAMILY}`;
  const measuredWidth = Math.ceil(context.measureText(options.label).width) + 24;
  const widthPx = Math.min(options.maxWidthPx, Math.max(48, measuredWidth));
  canvas.width = widthPx;

  context.font = `${fontWeight} ${fontSize}px ${SCREEN_UI_FONT_FAMILY}`;
  if (options.backgroundColorHex !== undefined) {
    context.fillStyle = options.backgroundColorHex;
    context.fillRect(0, 0, widthPx, heightPx);
  }
  context.fillStyle = options.textColorHex;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(options.label, widthPx / 2, heightPx / 2);

  const texture = new Texture(graphicsDevice, {
    width: widthPx,
    height: heightPx,
    format: PIXELFORMAT_RGBA8,
    mipmaps: false,
  });
  texture.setSource(canvas);
  setTileFaceTextureSampling(texture, graphicsDevice);
  return { texture, widthPx, heightPx };
}
