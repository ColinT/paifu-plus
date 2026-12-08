import { Vec3 } from 'playcanvas';
import {
  TABLE_FELT_TOP_Y,
  TILE_FACE_HEIGHT_UNITS,
  TILE_FACE_WIDTH_UNITS,
  TILE_THICKNESS_UNITS,
} from './tile-dimensions.js';

/** World-space felt square (PlayCanvas units); table mesh uses this as X/Z scale. */
export const TABLE_WORLD_EXTENT = 8;

export const TABLE_SURFACE_THICKNESS = 0.15;

export { TABLE_FELT_TOP_Y };

export const TABLE_CAMERA_POSITION = new Vec3(0, 5.6, 4.35);
export const TABLE_CAMERA_FOV = 36;

/** Compass seats: East, South, West, North (matches {@link ORIGINAL_SEATS_COMPASS_ORDER} index). */
export const COMPASS_SEAT_WORLD_POSITIONS: readonly Vec3[] = [
  new Vec3(0, 0.2, -3.15),
  new Vec3(3.15, 0.2, 0),
  new Vec3(0, 0.2, 3.15),
  new Vec3(-3.15, 0.2, 0),
];

export const DISCARD_POND_TILES_PER_ROW = 6;

const DISCARD_TILE_LAYOUT_SCALE = 0.38;

export const DISCARD_TILE_WORLD_WIDTH = TILE_FACE_WIDTH_UNITS * DISCARD_TILE_LAYOUT_SCALE;

export const DISCARD_TILE_WORLD_DEPTH = TILE_FACE_HEIGHT_UNITS * DISCARD_TILE_LAYOUT_SCALE;

export const DISCARD_TILE_WORLD_THICKNESS = TILE_THICKNESS_UNITS * DISCARD_TILE_LAYOUT_SCALE;

const DISCARD_TILE_PITCH_X = DISCARD_TILE_WORLD_WIDTH * 1.02;

const DISCARD_TILE_PITCH_Z = DISCARD_TILE_WORLD_DEPTH * 1.04;

const DISCARD_POND_ROW_GAP_Z = DISCARD_TILE_WORLD_DEPTH * 0.12;

type DiscardPondAxes = {
  readonly anchor: Vec3;
  readonly rowStep: Vec3;
  readonly columnStep: Vec3;
};

const DISCARD_POND_AXES_BY_SEAT_INDEX: readonly DiscardPondAxes[] = [
  {
    anchor: new Vec3(-2.55, TABLE_FELT_TOP_Y, -2.35),
    rowStep: new Vec3(DISCARD_TILE_PITCH_X, 0, 0),
    columnStep: new Vec3(0, 0, DISCARD_TILE_PITCH_Z + DISCARD_POND_ROW_GAP_Z),
  },
  {
    anchor: new Vec3(2.35, TABLE_FELT_TOP_Y, -2.55),
    rowStep: new Vec3(0, 0, DISCARD_TILE_PITCH_X),
    columnStep: new Vec3(-(DISCARD_TILE_PITCH_Z + DISCARD_POND_ROW_GAP_Z), 0, 0),
  },
  {
    anchor: new Vec3(2.55, TABLE_FELT_TOP_Y, 2.35),
    rowStep: new Vec3(-DISCARD_TILE_PITCH_X, 0, 0),
    columnStep: new Vec3(0, 0, -(DISCARD_TILE_PITCH_Z + DISCARD_POND_ROW_GAP_Z)),
  },
  {
    anchor: new Vec3(-2.35, TABLE_FELT_TOP_Y, 2.55),
    rowStep: new Vec3(0, 0, -DISCARD_TILE_PITCH_X),
    columnStep: new Vec3(DISCARD_TILE_PITCH_Z + DISCARD_POND_ROW_GAP_Z, 0, 0),
  },
];

export function getDiscardPondTileWorldPosition(seatIndex: number, discardIndex: number): Vec3 {
  const axes = DISCARD_POND_AXES_BY_SEAT_INDEX[seatIndex];
  if (axes === undefined) {
    return new Vec3(0, TABLE_FELT_TOP_Y, 0);
  }
  const row = Math.floor(discardIndex / DISCARD_POND_TILES_PER_ROW);
  const column = discardIndex % DISCARD_POND_TILES_PER_ROW;
  return new Vec3(
    axes.anchor.x + axes.rowStep.x * column + axes.columnStep.x * row,
    TABLE_FELT_TOP_Y + DISCARD_TILE_WORLD_THICKNESS * 0.5,
    axes.anchor.z + axes.rowStep.z * column + axes.columnStep.z * row,
  );
}
