import { Vec3 } from 'playcanvas';
import { OriginalSeat } from '@paifu/game-protocol';
import {
  getTableDiscardAlignmentSeatOffsetsForSeat,
  getTableDiscardAlignmentTuningValues,
  TableDiscardAlignmentSeatOffsetKey,
} from './table-discard-alignment-tuning.js';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
  getTableSeatYawDegreesFacingOrigin,
} from './table-seat-planar-geometry.js';
import { COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION } from './compass-widget-texture-dimensions.js';
import {
  DISCARD_TILE_FELT_SURFACE_CLEARANCE,
  TABLE_FELT_TOP_Y,
  TILE_FACE_HEIGHT_UNITS,
  TILE_FACE_WIDTH_UNITS,
  TILE_THICKNESS_UNITS,
} from './tile-dimensions.js';

/** Half edge length of the square table compass widget on the felt (world units). */
export const TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT = 0.62;

export { COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION };

export const DISCARD_POND_TILES_PER_ROW = 6;

/** Rows 0–1 wrap at {@link DISCARD_POND_TILES_PER_ROW}; row 2 extends along player right. */
export const DISCARD_POND_ROW_COUNT = 3;

export type DiscardPondGridCell = {
  readonly column: number;
  readonly row: number;
};

export function getDiscardPondGridColumnRow(discardIndex: number): DiscardPondGridCell {
  const tilesPerRow = DISCARD_POND_TILES_PER_ROW;
  const firstIndexOnExtendedThirdRow = tilesPerRow * (DISCARD_POND_ROW_COUNT - 1);
  if (discardIndex < firstIndexOnExtendedThirdRow) {
    return {
      column: discardIndex % tilesPerRow,
      row: Math.floor(discardIndex / tilesPerRow),
    };
  }
  return {
    column: discardIndex - firstIndexOnExtendedThirdRow,
    row: DISCARD_POND_ROW_COUNT - 1,
  };
}

/** World size multiplier for 3D discard, wall, and opponent-hand tiles on the table. */
export const DISCARD_TILE_LAYOUT_SCALE = 0.26;

export const DISCARD_TILE_WORLD_WIDTH = TILE_FACE_WIDTH_UNITS * DISCARD_TILE_LAYOUT_SCALE;

export const DISCARD_TILE_WORLD_DEPTH = TILE_FACE_HEIGHT_UNITS * DISCARD_TILE_LAYOUT_SCALE;

const DISCARD_TILE_THICKNESS_LAYOUT_SCALE = 0.72;

export const DISCARD_TILE_WORLD_THICKNESS =
  TILE_THICKNESS_UNITS * DISCARD_TILE_LAYOUT_SCALE * DISCARD_TILE_THICKNESS_LAYOUT_SCALE;

/** Top-left to top-left step at default tuning (footprint only; see {@link getDiscardColumnPitchWorld}). */
export const DISCARD_TILE_PITCH_ALONG_ROW = DISCARD_TILE_WORLD_WIDTH;

/** Row step at default tuning (footprint only; see {@link getDiscardRowPitchWorld}). */
export const DISCARD_TILE_PITCH_BETWEEN_ROWS = DISCARD_TILE_WORLD_DEPTH;

export function getDiscardColumnPitchWorld(): number {
  const alignment = getTableDiscardAlignmentTuningValues();
  return DISCARD_TILE_WORLD_WIDTH + alignment.discardColumnGap;
}

export function getDiscardRowPitchWorld(): number {
  const alignment = getTableDiscardAlignmentTuningValues();
  return DISCARD_TILE_WORLD_DEPTH + alignment.discardRowGap;
}

export { DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET as DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET } from './table-discard-alignment-tuning.js';

export type { TableSeatViewBasisXZ as SeatViewBasisXZ } from './table-seat-planar-geometry.js';
export {
  getTableSeatViewBasisXZ as getSeatViewBasisXZ,
  getTableSeatYawDegreesFacingOrigin as getDiscardTileYawDegrees,
  rotatePlanarXzByYawDegrees as rotateYawXZ,
} from './table-seat-planar-geometry.js';

type DiscardPondAnchorCornerSign = {
  readonly signX: number;
  readonly signZ: number;
};

/**
 * Compass chamfer corner on the seat's bottom-left (max towardSeat and max playerLeft). See plan
 * left-adjacent chamfer when facing center: E→SW, S→SE, W→NE, N→NW.
 */
const DISCARD_POND_ANCHOR_CORNER_SIGN_BY_ORIGINAL_SEAT: Record<
  OriginalSeat,
  DiscardPondAnchorCornerSign
> = {
  [OriginalSeat.East]: { signX: -1, signZ: 1 },
  [OriginalSeat.South]: { signX: 1, signZ: 1 },
  [OriginalSeat.West]: { signX: 1, signZ: -1 },
  [OriginalSeat.North]: { signX: -1, signZ: -1 },
};

export function getCompassChamferedCornerWorldXZ(
  cornerSignX: number,
  cornerSignZ: number,
): { readonly x: number; readonly z: number } {
  const halfExtent = TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT;
  const chamfer = COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION * (2 * halfExtent);
  const inset = halfExtent - chamfer;
  return { x: cornerSignX * inset, z: cornerSignZ * inset };
}

export function getDiscardPondAnchorWorldXZ(
  originalSeat: OriginalSeat,
  seatPositionX: number,
  seatPositionZ: number,
): {
  readonly x: number;
  readonly z: number;
} {
  const cornerSign = DISCARD_POND_ANCHOR_CORNER_SIGN_BY_ORIGINAL_SEAT[originalSeat];
  const chamfer = getCompassChamferedCornerWorldXZ(cornerSign.signX, cornerSign.signZ);
  const alignment = getTableDiscardAlignmentTuningValues();
  const seatOffsets = getTableDiscardAlignmentSeatOffsetsForSeat(originalSeat);
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const seatOffset = getPlanarWorldOffsetFromSeatBasis(
    basis,
    seatOffsets[TableDiscardAlignmentSeatOffsetKey.AlongPlayerRight],
    seatOffsets[TableDiscardAlignmentSeatOffsetKey.AlongTowardSeat],
  );
  return {
    x: chamfer.x + cornerSign.signX * alignment.gapAlongCornerSignX + seatOffset.x,
    z: chamfer.z + cornerSign.signZ * alignment.gapAlongCornerSignZ + seatOffset.z,
  };
}

export function getDiscardTileTopLeftWorldXZ(
  originalSeat: OriginalSeat,
  discardIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): { readonly x: number; readonly z: number } {
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const anchor = getDiscardPondAnchorWorldXZ(originalSeat, seatPositionX, seatPositionZ);
  const gridCell = getDiscardPondGridColumnRow(discardIndex);
  const columnPitch = getDiscardColumnPitchWorld();
  const rowPitch = getDiscardRowPitchWorld();
  const gridOffset = getPlanarWorldOffsetFromSeatBasis(
    basis,
    gridCell.column * columnPitch,
    gridCell.row * rowPitch,
  );
  return {
    x: anchor.x + gridOffset.x,
    z: anchor.z + gridOffset.z,
  };
}

export function getDiscardTileCenterWorldXZ(
  originalSeat: OriginalSeat,
  discardIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): { readonly x: number; readonly z: number } {
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const topLeft = getDiscardTileTopLeftWorldXZ(
    originalSeat,
    discardIndex,
    seatPositionX,
    seatPositionZ,
  );
  const centerOffset = getPlanarWorldOffsetFromSeatBasis(
    basis,
    DISCARD_TILE_WORLD_WIDTH * 0.5,
    DISCARD_TILE_WORLD_DEPTH * 0.5,
  );
  return {
    x: topLeft.x + centerOffset.x,
    z: topLeft.z + centerOffset.z,
  };
}

/**
 * Local footprint offset from tile center to top-left: −halfWidth on local +X, −halfDepth on
 * local +Z (toward seat along back edge); face top points toward table center (−local Z).
 */
export function getDiscardTileTopLeftOffsetFromCenterLocal(
  halfWidth: number,
  halfDepth: number,
): { readonly localX: number; readonly localZ: number } {
  return { localX: -halfWidth, localZ: -halfDepth };
}

export function getDiscardPondTileFeltLocalY(seatPositionY: number): number {
  return TABLE_FELT_TOP_Y - seatPositionY + DISCARD_TILE_FELT_SURFACE_CLEARANCE;
}

export function getDiscardPondTileLocalPosition(
  originalSeat: OriginalSeat,
  seatPosition: Vec3,
  discardIndex: number,
): Vec3 {
  const center = getDiscardTileCenterWorldXZ(
    originalSeat,
    discardIndex,
    seatPosition.x,
    seatPosition.z,
  );
  return new Vec3(
    center.x - seatPosition.x,
    getDiscardPondTileFeltLocalY(seatPosition.y),
    center.z - seatPosition.z,
  );
}

/** Face-up on the felt; yaw rotates the footprint so the face front points toward center. */
export function getDiscardPondTileEulerAnglesForSeat(seatPosition: Vec3): Vec3 {
  const yawDegrees = getTableSeatYawDegreesFacingOrigin(seatPosition.x, seatPosition.z);
  return new Vec3(0, yawDegrees, 0);
}
