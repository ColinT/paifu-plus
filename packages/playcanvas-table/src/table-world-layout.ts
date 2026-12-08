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

const scratchTowardCenter = new Vec3();
const scratchRowTangent = new Vec3();
const scratchPondCenter = new Vec3();
const scratchFirstTile = new Vec3();

function getSeatTowardCenterDirectionXZ(seatPosition: Vec3, out: Vec3): Vec3 {
  out.set(-seatPosition.x, 0, -seatPosition.z);
  const length = Math.hypot(out.x, out.z);
  if (length < 1e-6) {
    out.set(0, 0, 1);
    return out;
  }
  out.mulScalar(1 / length);
  return out;
}

function getSeatRowTangentXZ(towardCenter: Vec3, out: Vec3): Vec3 {
  out.set(-towardCenter.z, 0, towardCenter.x);
  return out;
}

function getDiscardPondFirstRowCenterLocalOffset(seatPosition: Vec3, out: Vec3): Vec3 {
  const seatAxisLength = Math.hypot(seatPosition.x, seatPosition.z);
  if (seatAxisLength < 1e-6) {
    out.set(0, 0, DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET);
    return out;
  }
  const seatAxisX = seatPosition.x / seatAxisLength;
  const seatAxisZ = seatPosition.z / seatAxisLength;
  const firstRowCenterFromTableCenter =
    TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT +
    DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET +
    DISCARD_TILE_WORLD_DEPTH * 0.5;
  const worldCenterX = seatAxisX * firstRowCenterFromTableCenter;
  const worldCenterZ = seatAxisZ * firstRowCenterFromTableCenter;
  out.set(worldCenterX - seatPosition.x, 0, worldCenterZ - seatPosition.z);
  return out;
}

/** Discard tile layout in compass-seat anchor local space (anchor origin at marker). */
export function getDiscardPondLayoutForSeat(seatPosition: Vec3): DiscardPondLayout {
  const towardCenter = getSeatTowardCenterDirectionXZ(seatPosition, scratchTowardCenter);
  const rowTangent = getSeatRowTangentXZ(towardCenter, scratchRowTangent);
  const rowSpan = (DISCARD_POND_TILES_PER_ROW - 1) * DISCARD_TILE_PITCH_ALONG_ROW;
  const halfRowSpan = rowSpan * 0.5;
  getDiscardPondFirstRowCenterLocalOffset(seatPosition, scratchPondCenter);
  scratchFirstTile.copy(scratchPondCenter);
  scratchRowTangent.copy(rowTangent).mulScalar(-halfRowSpan);
  scratchFirstTile.add(scratchRowTangent);
  return {
    rowStep: rowTangent.clone().mulScalar(DISCARD_TILE_PITCH_ALONG_ROW),
    columnStep: towardCenter.clone().mulScalar(DISCARD_TILE_PITCH_BETWEEN_ROWS),
    firstTileLocalOffset: scratchFirstTile.clone(),
  };
}

/**
 * Shift so the active discard group's centroid sits on the seat → table-center axis (aligned with
 * the compass widget), not the left end of a six-wide row.
 */
export function getDiscardPondActiveGroupCentroidShift(
  seatPosition: Vec3,
  activeDiscardCount: number,
): Vec3 {
  if (activeDiscardCount <= 0) {
    return new Vec3(0, 0, 0);
  }
  const layout = getDiscardPondLayoutForSeat(seatPosition);
  getDiscardPondFirstRowCenterLocalOffset(seatPosition, scratchPondCenter);
  let sumX = 0;
  let sumZ = 0;
  for (let discardIndex = 0; discardIndex < activeDiscardCount; discardIndex += 1) {
    const row = Math.floor(discardIndex / DISCARD_POND_TILES_PER_ROW);
    const column = discardIndex % DISCARD_POND_TILES_PER_ROW;
    sumX += layout.firstTileLocalOffset.x + layout.rowStep.x * column + layout.columnStep.x * row;
    sumZ += layout.firstTileLocalOffset.z + layout.rowStep.z * column + layout.columnStep.z * row;
  }
  const centroidX = sumX / activeDiscardCount;
  const centroidZ = sumZ / activeDiscardCount;
  return new Vec3(scratchPondCenter.x - centroidX, 0, scratchPondCenter.z - centroidZ);
}

export function getDiscardPondTileLocalPosition(
  seatPosition: Vec3,
  discardIndex: number,
  activeDiscardCount: number,
): Vec3 {
  const layout = getDiscardPondLayoutForSeat(seatPosition);
  const row = Math.floor(discardIndex / DISCARD_POND_TILES_PER_ROW);
  const column = discardIndex % DISCARD_POND_TILES_PER_ROW;
  const centroidShift = getDiscardPondActiveGroupCentroidShift(seatPosition, activeDiscardCount);
  return new Vec3(
    layout.firstTileLocalOffset.x +
      layout.rowStep.x * column +
      layout.columnStep.x * row +
      centroidShift.x,
    TABLE_FELT_TOP_Y - seatPosition.y,
    layout.firstTileLocalOffset.z +
      layout.rowStep.z * column +
      layout.columnStep.z * row +
      centroidShift.z,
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
