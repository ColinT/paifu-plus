import { Color } from 'playcanvas';

const HAND_TILE_FLAT_BACK_RGB = {
  red: 0.93,
  green: 0.78,
  blue: 0.38,
} as const;

const HAND_TILE_SIDE_CARAMEL_RGB = {
  red: 0.7812,
  green: 0.6552,
  blue: 0.3192,
} as const;

const HAND_TILE_FACE_IVORY_RGB = {
  red: 0.97,
  green: 0.95,
  blue: 0.9,
} as const;

/** Upper side-band cream is face ivory scaled by this gain. */
export const HAND_TILE_SIDE_CREAM_GAIN = 0.76;

export const HAND_TILE_FACE_EMISSIVE_RGB = {
  red: 1,
  green: 1,
  blue: 1,
} as const;

/** Shared unlit emissive intensity for hand, discard, wall, and seat tiles. */
export const HAND_TILE_UNLIT_EMISSIVE_INTENSITY = 0.8;

export function getHandTileBackColorFromTuning(): Color {
  return new Color(
    HAND_TILE_FLAT_BACK_RGB.red,
    HAND_TILE_FLAT_BACK_RGB.green,
    HAND_TILE_FLAT_BACK_RGB.blue,
  );
}

export function getHandTileTopCreamColorFromTuning(): Color {
  return new Color(
    HAND_TILE_FACE_IVORY_RGB.red,
    HAND_TILE_FACE_IVORY_RGB.green,
    HAND_TILE_FACE_IVORY_RGB.blue,
  );
}

export function getHandTileSideCaramelColorFromTuning(): Color {
  return new Color(
    HAND_TILE_SIDE_CARAMEL_RGB.red,
    HAND_TILE_SIDE_CARAMEL_RGB.green,
    HAND_TILE_SIDE_CARAMEL_RGB.blue,
  );
}
