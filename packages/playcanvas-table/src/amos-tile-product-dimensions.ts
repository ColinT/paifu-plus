/** AMOS SMART / MASTERS riichi tile (height × width × thickness), 28 × 21 × 16.5 mm. */
export const AMOS_TILE_FACE_HEIGHT_MM = 28;
export const AMOS_TILE_FACE_WIDTH_MM = 21;
export const AMOS_TILE_THICKNESS_MM = 16.5;

const faceHeightReferenceMillimeters = AMOS_TILE_FACE_HEIGHT_MM;

/** World units: tile face height normalized to 1. */
export const AMOS_TILE_FACE_HEIGHT_UNITS = 1;

export const AMOS_TILE_FACE_WIDTH_UNITS = AMOS_TILE_FACE_WIDTH_MM / faceHeightReferenceMillimeters;

export const AMOS_TILE_THICKNESS_UNITS = AMOS_TILE_THICKNESS_MM / faceHeightReferenceMillimeters;

/** Center-to-center spacing for gapless adjacent **slots** (world units). */
export const HAND_SLOT_PITCH_UNITS = AMOS_TILE_FACE_WIDTH_UNITS;

/** @deprecated Use {@link HAND_SLOT_PITCH_UNITS}. */
export const AMOS_HAND_TILE_SPACING_UNITS = HAND_SLOT_PITCH_UNITS;

/** Tile face width inset inside slot (small visual gap between tile faces). */
export const HAND_TILE_FACE_WIDTH_INSET_SCALE = 0.9;

export const HAND_TILE_FACE_WIDTH_UNITS =
  AMOS_TILE_FACE_WIDTH_UNITS * HAND_TILE_FACE_WIDTH_INSET_SCALE;

/** Extra pitch before the tsumo slot (Mahjong Soul–style hand row). */
export const HAND_TSUMO_SLOT_GAP_UNITS = AMOS_TILE_FACE_WIDTH_UNITS * 0.55;

/** @deprecated Use {@link HAND_TSUMO_SLOT_GAP_UNITS}. */
export const AMOS_HAND_TSUMO_GAP_UNITS = HAND_TSUMO_SLOT_GAP_UNITS;

/** Hover lift on tile child local Y (~26% of face height). */
export const HAND_TILE_HOVER_LIFT_LOCAL = AMOS_TILE_FACE_HEIGHT_UNITS * 0.26;

/** @deprecated Use {@link HAND_TILE_HOVER_LIFT_LOCAL}. */
export const AMOS_HAND_TILE_HOVER_LIFT_UNITS = HAND_TILE_HOVER_LIFT_LOCAL;

/** Draw-order boost when hovered so the lifted tile paints above neighbors. */
export const AMOS_HAND_TILE_HOVER_DEPTH_OFFSET_UNITS = 0.08;

/** Tile center Y in slot local space (slot origin is row floor). */
export const HAND_TILE_CENTER_LOCAL_Y = AMOS_TILE_FACE_HEIGHT_UNITS * 0.5;

/** @deprecated Camera still targets this world Y row. */
export const HAND_ROW_TILE_CENTER_Y = HAND_TILE_CENTER_LOCAL_Y;

/** Hand row lives below the table so the perspective camera never draws it. */
export const HAND_ROW_WORLD_ORIGIN_Y = -18;

/** Soul-style bottom-centered hand ortho viewport (normalized x, y, width, height). */
export const HAND_CAMERA_VIEWPORT_WIDTH_FRACTION = 0.62;
export const HAND_CAMERA_VIEWPORT_HEIGHT_FRACTION = 0.26;
export const HAND_CAMERA_VIEWPORT_X_FRACTION = (1 - HAND_CAMERA_VIEWPORT_WIDTH_FRACTION) * 0.5;

/** Table felt top (world Y); matches table box center 0 with height scale 0.15. */
export const TABLE_FELT_TOP_Y = 0.075;
