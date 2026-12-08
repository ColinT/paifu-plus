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

/** Half edge length of the square table compass widget on the felt (world units). */
export const TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT = 0.62;

/** Chamfer on compass panel texture (`create-compass-widget-texture.ts`). */
const COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION = 44 / 512;

/**
 * Compass seats: East, South, West, North (matches {@link ORIGINAL_SEATS_COMPASS_ORDER} index).
 * Camera sits on +Z looking toward origin — East at +Z matches the compass widget (self at bottom).
 */
export const COMPASS_SEAT_WORLD_POSITIONS: readonly Vec3[] = [
  new Vec3(0, 0.2, 3.15),
  new Vec3(3.15, 0.2, 0),
  new Vec3(0, 0.2, -3.15),
  new Vec3(-3.15, 0.2, 0),
];

export const DISCARD_POND_TILES_PER_ROW = 6;

const DISCARD_TILE_LAYOUT_SCALE = 0.26;

export const DISCARD_TILE_WORLD_WIDTH = TILE_FACE_WIDTH_UNITS * DISCARD_TILE_LAYOUT_SCALE;

export const DISCARD_TILE_WORLD_DEPTH = TILE_FACE_HEIGHT_UNITS * DISCARD_TILE_LAYOUT_SCALE;

const DISCARD_TILE_THICKNESS_LAYOUT_SCALE = 0.55;

export const DISCARD_TILE_WORLD_THICKNESS =
  TILE_THICKNESS_UNITS * DISCARD_TILE_LAYOUT_SCALE * DISCARD_TILE_THICKNESS_LAYOUT_SCALE;

const DISCARD_TILE_GAP_ALONG_ROW = DISCARD_TILE_WORLD_WIDTH * 0.34;

const DISCARD_TILE_GAP_BETWEEN_ROWS = DISCARD_TILE_WORLD_DEPTH * 0.28;

const DISCARD_TILE_PITCH_ALONG_ROW = DISCARD_TILE_WORLD_WIDTH + DISCARD_TILE_GAP_ALONG_ROW;

const DISCARD_TILE_PITCH_BETWEEN_ROWS = DISCARD_TILE_WORLD_DEPTH + DISCARD_TILE_GAP_BETWEEN_ROWS;

const DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET = 0.14;

type DiscardPondLayout = {
  readonly rowStep: Vec3;
  readonly columnStep: Vec3;
  readonly firstTileLocalOffset: Vec3;
};

const scratchCompassCorner = new Vec3();
const scratchFirstTileWorld = new Vec3();

type DiscardPondSeatLayout = {
  readonly cornerSignX: number;
  readonly cornerSignZ: number;
  readonly rowStepUnit: Vec3;
  readonly columnStepUnit: Vec3;
};

/**
 * Chamfered compass corner on the player's left when they face the table center (E→SW, S→SE, W→NE,
 * N→NW). Rows run along the widget edge away from that corner; further rows step toward the seat.
 */
const DISCARD_POND_LAYOUT_BY_SEAT_INDEX: readonly DiscardPondSeatLayout[] = [
  {
    cornerSignX: -1,
    cornerSignZ: 1,
    rowStepUnit: new Vec3(1, 0, 0),
    columnStepUnit: new Vec3(0, 0, 1),
  },
  {
    cornerSignX: 1,
    cornerSignZ: 1,
    rowStepUnit: new Vec3(0, 0, -1),
    columnStepUnit: new Vec3(1, 0, 0),
  },
  {
    cornerSignX: 1,
    cornerSignZ: -1,
    rowStepUnit: new Vec3(-1, 0, 0),
    columnStepUnit: new Vec3(0, 0, -1),
  },
  {
    cornerSignX: -1,
    cornerSignZ: -1,
    rowStepUnit: new Vec3(0, 0, 1),
    columnStepUnit: new Vec3(-1, 0, 0),
  },
];

function getCompassWidgetChamferedCornerWorld(signX: number, signZ: number, out: Vec3): Vec3 {
  const halfExtent = TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT;
  const chamfer = COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION * (2 * halfExtent);
  out.set(signX * (halfExtent - chamfer), 0, signZ * (halfExtent - chamfer));
  return out;
}

/** Discard tile layout in compass-seat anchor local space (anchor origin at marker). */
export function getDiscardPondLayoutForSeatIndex(
  seatIndex: number,
  seatPosition: Vec3,
): DiscardPondLayout {
  const seatLayout =
    DISCARD_POND_LAYOUT_BY_SEAT_INDEX[seatIndex] ?? DISCARD_POND_LAYOUT_BY_SEAT_INDEX[0]!;

  getCompassWidgetChamferedCornerWorld(
    seatLayout.cornerSignX,
    seatLayout.cornerSignZ,
    scratchCompassCorner,
  );

  const halfWidth = DISCARD_TILE_WORLD_WIDTH * 0.5;
  const halfDepth = DISCARD_TILE_WORLD_DEPTH * 0.5;
  const gap = DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET;

  scratchFirstTileWorld.set(
    scratchCompassCorner.x + seatLayout.cornerSignX * (gap + halfWidth),
    0,
    scratchCompassCorner.z + seatLayout.cornerSignZ * (gap + halfDepth),
  );

  const firstTileLocalOffset = new Vec3(
    scratchFirstTileWorld.x - seatPosition.x,
    0,
    scratchFirstTileWorld.z - seatPosition.z,
  );

  return {
    rowStep: seatLayout.rowStepUnit.clone().mulScalar(DISCARD_TILE_PITCH_ALONG_ROW),
    columnStep: seatLayout.columnStepUnit.clone().mulScalar(DISCARD_TILE_PITCH_BETWEEN_ROWS),
    firstTileLocalOffset,
  };
}

export function getDiscardPondTileLocalPosition(
  seatIndex: number,
  seatPosition: Vec3,
  discardIndex: number,
): Vec3 {
  const layout = getDiscardPondLayoutForSeatIndex(seatIndex, seatPosition);
  const row = Math.floor(discardIndex / DISCARD_POND_TILES_PER_ROW);
  const column = discardIndex % DISCARD_POND_TILES_PER_ROW;
  return new Vec3(
    layout.firstTileLocalOffset.x + layout.rowStep.x * column + layout.columnStep.x * row,
    TABLE_FELT_TOP_Y - seatPosition.y,
    layout.firstTileLocalOffset.z + layout.rowStep.z * column + layout.columnStep.z * row,
  );
}

/**
 * Shared yaw for every discard in a pond (axis-aligned with the compass widget). Face top toward
 * table center; back edge toward the compass seat. Per-tile rotation toward center skews rows.
 */
export function getDiscardPondTileEulerAnglesForSeat(seatPosition: Vec3): Vec3 {
  const toCenterX = -seatPosition.x;
  const toCenterZ = -seatPosition.z;
  const toCenterLength = Math.hypot(toCenterX, toCenterZ);
  if (toCenterLength < 1e-6) {
    return new Vec3(0, 0, 0);
  }
  const yawRadians = Math.atan2(toCenterX, toCenterZ);
  const yawDegrees = (yawRadians * 180) / Math.PI + 180;
  return new Vec3(0, yawDegrees, 0);
}
