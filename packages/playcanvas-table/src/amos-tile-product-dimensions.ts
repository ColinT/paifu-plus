/** AMOS SMART / MASTERS riichi tile (height × width × thickness), 28 × 21 × 16.5 mm. */
export const AMOS_TILE_FACE_HEIGHT_MM = 28;
export const AMOS_TILE_FACE_WIDTH_MM = 21;
export const AMOS_TILE_THICKNESS_MM = 16.5;

const faceHeightReferenceMillimeters = AMOS_TILE_FACE_HEIGHT_MM;

/** World units: tile face height normalized to 1. */
export const AMOS_TILE_FACE_HEIGHT_UNITS = 1;

export const AMOS_TILE_FACE_WIDTH_UNITS = AMOS_TILE_FACE_WIDTH_MM / faceHeightReferenceMillimeters;

export const AMOS_TILE_THICKNESS_UNITS = AMOS_TILE_THICKNESS_MM / faceHeightReferenceMillimeters;

/** Gap between adjacent hand tiles (world units). */
export const AMOS_HAND_TILE_SPACING_UNITS = AMOS_TILE_FACE_WIDTH_UNITS + 0.05;

/** Vertical lift when hovering a discardable tile (world units). */
export const AMOS_HAND_TILE_HOVER_LIFT_UNITS = AMOS_TILE_THICKNESS_UNITS * 0.55;

/** Table felt top (world Y); matches table box center 0 with height scale 0.15. */
export const TABLE_FELT_TOP_Y = 0.075;
