import { Vec2, Vec3 } from 'playcanvas';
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

const DISCARD_TILE_LAYOUT_SCALE = 0.36;

export const DISCARD_TILE_WORLD_WIDTH = TILE_FACE_WIDTH_UNITS * DISCARD_TILE_LAYOUT_SCALE;

export const DISCARD_TILE_WORLD_DEPTH = TILE_FACE_HEIGHT_UNITS * DISCARD_TILE_LAYOUT_SCALE;

export const DISCARD_TILE_WORLD_THICKNESS = TILE_THICKNESS_UNITS * DISCARD_TILE_LAYOUT_SCALE;

const DISCARD_TILE_PITCH_ALONG_ROW = DISCARD_TILE_WORLD_WIDTH * 1.02;

const DISCARD_TILE_PITCH_BETWEEN_ROWS = DISCARD_TILE_WORLD_DEPTH * 1.08;

/** Distance from table center to the near edge of each discard pond (in world X/Z). */
const DISCARD_POND_RADIUS_FROM_CENTER = 1.85;

type DiscardPondLayout = {
  readonly anchor: Vec3;
  readonly rowStep: Vec3;
  readonly columnStep: Vec3;
  readonly yawDegrees: number;
};

function getDiscardPondLayout(seatIndex: number): DiscardPondLayout {
  const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? new Vec3(0, 0.2, 0);
  const rowSpan = (DISCARD_POND_TILES_PER_ROW - 1) * DISCARD_TILE_PITCH_ALONG_ROW;
  const halfRowSpan = rowSpan * 0.5;

  const seatX = seatPosition.x;
  const seatZ = seatPosition.z;

  if (Math.abs(seatZ) >= Math.abs(seatX)) {
    const isEast = seatZ < 0;
    const towardCenterZ = isEast ? 1 : -1;
    const pondZ = towardCenterZ * DISCARD_POND_RADIUS_FROM_CENTER;
    return {
      anchor: new Vec3(-halfRowSpan, 0, pondZ),
      rowStep: new Vec3(DISCARD_TILE_PITCH_ALONG_ROW, 0, 0),
      columnStep: new Vec3(0, 0, towardCenterZ * DISCARD_TILE_PITCH_BETWEEN_ROWS),
      yawDegrees: isEast ? 0 : 180,
    };
  }

  const isSouth = seatX > 0;
  const towardCenterX = isSouth ? -1 : 1;
  const pondX = towardCenterX * DISCARD_POND_RADIUS_FROM_CENTER;
  return {
    anchor: new Vec3(pondX, 0, -halfRowSpan),
    rowStep: new Vec3(0, 0, DISCARD_TILE_PITCH_ALONG_ROW),
    columnStep: new Vec3(towardCenterX * DISCARD_TILE_PITCH_BETWEEN_ROWS, 0, 0),
    yawDegrees: isSouth ? 90 : 270,
  };
}

export function getDiscardPondTileWorldPosition(seatIndex: number, discardIndex: number): Vec3 {
  const layout = getDiscardPondLayout(seatIndex);
  const row = Math.floor(discardIndex / DISCARD_POND_TILES_PER_ROW);
  const column = discardIndex % DISCARD_POND_TILES_PER_ROW;
  return new Vec3(
    layout.anchor.x + layout.rowStep.x * column + layout.columnStep.x * row,
    TABLE_FELT_TOP_Y + DISCARD_TILE_WORLD_THICKNESS * 0.5,
    layout.anchor.z + layout.rowStep.z * column + layout.columnStep.z * row,
  );
}

export function getDiscardPondTileYawDegrees(seatIndex: number): number {
  return getDiscardPondLayout(seatIndex).yawDegrees;
}

export function getDiscardPondTileHalfExtents(): Vec2 {
  return new Vec2(DISCARD_TILE_WORLD_WIDTH * 0.5, DISCARD_TILE_WORLD_DEPTH * 0.5);
}
