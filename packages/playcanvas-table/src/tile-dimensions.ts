/** Typical Japanese riichi tile face (height × width × thickness): 28 × 21 × 16.5 mm. */
export const RIICHI_TILE_FACE_HEIGHT_MM = 28;
export const RIICHI_TILE_FACE_WIDTH_MM = 21;
export const RIICHI_TILE_THICKNESS_MM = 16.5;

const faceHeightReferenceMillimeters = RIICHI_TILE_FACE_HEIGHT_MM;

/** World units: tile face height normalized to 1. */
export const TILE_FACE_HEIGHT_UNITS = 1;

export const TILE_FACE_WIDTH_UNITS = RIICHI_TILE_FACE_WIDTH_MM / faceHeightReferenceMillimeters;

export const TILE_THICKNESS_UNITS = RIICHI_TILE_THICKNESS_MM / faceHeightReferenceMillimeters;

/** Center-to-center spacing for gapless adjacent **slots** (world units). */
export const HAND_SLOT_PITCH_UNITS = TILE_FACE_WIDTH_UNITS;

/** Tile face width inset inside slot (small visual gap between tile faces). */
export const HAND_TILE_FACE_WIDTH_INSET_SCALE = 0.9;

/** Suit art scale inside `front.svg` ivory (leaves cream margin on all sides). */
export const TILE_FACE_ART_INSET_SCALE = 0.9;

/** Hand row sprite lip: cream to caramel 6:4 (caramel lower band height fraction). */
export const HAND_TILE_SPRITE_CARAMEL_BAND_HEIGHT_FRACTION = 4 / 10;

/** 3D discard side walls: cream to caramel 7:3. */
export const DISCARD_TILE_SIDE_CARAMEL_BAND_HEIGHT_FRACTION = 3 / 10;

/** Darks rim/bottom solids vs bright textured face (multiplier on hand tile base colors). */
export const DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN = 0.84;

export const DISCARD_TILE_SIDE_CREAM_COLOR_GAIN = 0.76;

/** Tsumogiri top face stays brighter than cream/caramel sides (tedashi uses full hand face emissive). */
export const DISCARD_TILE_TSUMOGIRI_FACE_EMISSIVE_GAIN = 0.94;

export const HAND_TILE_FACE_WIDTH_UNITS = TILE_FACE_WIDTH_UNITS * HAND_TILE_FACE_WIDTH_INSET_SCALE;

/** Extra pitch before the tsumo slot (separated draw tile in the hand row). */
export const HAND_TSUMO_SLOT_GAP_UNITS = TILE_FACE_WIDTH_UNITS * 0.55;

/** Hover lift as a fraction of tile face height (hand UI screen space and 3D local Y). */
export const HAND_TILE_HOVER_LIFT_HEIGHT_FRACTION = 0.3;

export const HAND_TILE_HOVER_LIFT_LOCAL =
  TILE_FACE_HEIGHT_UNITS * HAND_TILE_HOVER_LIFT_HEIGHT_FRACTION;

/** Draw-order boost when hovered so the lifted tile paints above neighbors. */
export const HAND_TILE_HOVER_DEPTH_OFFSET_UNITS = 0.08;

/** Tile center Y in slot local space (slot origin is row floor). */
export const HAND_TILE_CENTER_LOCAL_Y = TILE_FACE_HEIGHT_UNITS * 0.5;

/** @deprecated Camera still targets this world Y row. */
export const HAND_ROW_TILE_CENTER_Y = HAND_TILE_CENTER_LOCAL_Y;

/** World Y origin for the hand slot row (hand-only layer). */
export const HAND_ROW_WORLD_ORIGIN_Y = 0;

/** Bottom-centered hand ortho viewport (normalized x, y, width, height). */
export const HAND_CAMERA_VIEWPORT_WIDTH_FRACTION = 0.62;
export const HAND_CAMERA_VIEWPORT_HEIGHT_FRACTION = 0.26;
export const HAND_CAMERA_VIEWPORT_X_FRACTION = (1 - HAND_CAMERA_VIEWPORT_WIDTH_FRACTION) * 0.5;

/** Table felt top (world Y); matches table box center 0 with height scale 0.15. */
export const TABLE_FELT_TOP_Y = 0.075;

/** Lift discard mesh bottoms slightly above the felt to avoid coplanar z-fighting. */
export const DISCARD_TILE_FELT_SURFACE_CLEARANCE = 0.0018;
