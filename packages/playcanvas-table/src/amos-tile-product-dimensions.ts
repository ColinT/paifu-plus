/** AMOS SMART / MASTERS riichi tile (height × width × thickness), 28 × 21 × 16.5 mm. */
export const AMOS_TILE_FACE_HEIGHT_MM = 28;
export const AMOS_TILE_FACE_WIDTH_MM = 21;
export const AMOS_TILE_THICKNESS_MM = 16.5;

const faceHeightReferenceMillimeters = AMOS_TILE_FACE_HEIGHT_MM;

/** World units: tile face height normalized to 1. */
export const AMOS_TILE_FACE_HEIGHT_UNITS = 1;

export const AMOS_TILE_FACE_WIDTH_UNITS = AMOS_TILE_FACE_WIDTH_MM / faceHeightReferenceMillimeters;

export const AMOS_TILE_THICKNESS_UNITS = AMOS_TILE_THICKNESS_MM / faceHeightReferenceMillimeters;

/** Center-to-center spacing for gapless adjacent tiles (world units). */
export const AMOS_HAND_TILE_SPACING_UNITS = AMOS_TILE_FACE_WIDTH_UNITS;

/** Extra gap before the tsumo tile (Mahjong Soul–style hand row). */
export const AMOS_HAND_TSUMO_GAP_UNITS = AMOS_TILE_FACE_WIDTH_UNITS * 0.55;

/** Hover lift (~26% of face height, Soul-style pop). */
export const AMOS_HAND_TILE_HOVER_LIFT_UNITS = AMOS_TILE_FACE_HEIGHT_UNITS * 0.26;

/** Draw-order boost when hovered so the lifted tile paints above neighbors. */
export const AMOS_HAND_TILE_HOVER_DEPTH_OFFSET_UNITS = 0.08;

/** Hand tiles stand on this Y in the orthographic hand scene. */
export const HAND_ROW_TILE_CENTER_Y = AMOS_TILE_FACE_HEIGHT_UNITS * 0.5;

/** Table felt top (world Y); matches table box center 0 with height scale 0.15. */
export const TABLE_FELT_TOP_Y = 0.075;
