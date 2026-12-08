import { HAND_UI_TILE_DISPLAY_WIDTH_PX } from './hand-screen-ui-dimensions.js';
import { RIICHI_TILE_FACE_HEIGHT_MM, RIICHI_TILE_FACE_WIDTH_MM } from './tile-dimensions.js';

/**
 * SVG failure fallback: rasterize text at higher resolution than the on-screen hand tile width so
 * {@link HAND_UI_TILE_DISPLAY_WIDTH_PX} stretch stays readable.
 */
export const TILE_LABEL_TEXTURE_WIDTH_SCALE_FROM_HAND_DISPLAY = 4.2;

export const TILE_LABEL_TEXTURE_WIDTH_PX = Math.round(
  HAND_UI_TILE_DISPLAY_WIDTH_PX * TILE_LABEL_TEXTURE_WIDTH_SCALE_FROM_HAND_DISPLAY,
);

export const TILE_LABEL_TEXTURE_HEIGHT_PX = Math.round(
  (TILE_LABEL_TEXTURE_WIDTH_PX * RIICHI_TILE_FACE_HEIGHT_MM) / RIICHI_TILE_FACE_WIDTH_MM,
);

export const TILE_LABEL_FACE_FILL_COLOR = '#f5f1e8';
export const TILE_LABEL_BORDER_COLOR = '#6a655c';
export const TILE_LABEL_TEXT_COLOR = '#1a1a22';

export const TILE_LABEL_BORDER_WIDTH_PX = 4;
export const TILE_LABEL_BORDER_INSET_PX = 8;

export const TILE_LABEL_FONT_WEIGHT = 600;
export const TILE_LABEL_FONT_FAMILY = 'system-ui, "Segoe UI", sans-serif';

/** Extra vertical gap between wrapped label lines (added to font size). */
export const TILE_LABEL_LINE_LEADING_PX = 6;

/** Labels with more words are wrapped onto two lines. */
export const TILE_LABEL_MAX_WORDS_ON_ONE_LINE = 2;

/** Font sizes stepped by label character count (longest registry labels are under 15 chars). */
export const TILE_LABEL_FONT_SIZE_SHORT_PX = 38;
export const TILE_LABEL_FONT_SIZE_MEDIUM_PX = 32;
export const TILE_LABEL_FONT_SIZE_LONG_PX = 26;

export const TILE_LABEL_MEDIUM_FONT_MIN_LABEL_LENGTH = 11;
export const TILE_LABEL_LONG_FONT_MIN_LABEL_LENGTH = 15;
