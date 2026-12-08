import { Vec3 } from 'playcanvas';
import {
  getTableDiscardAlignmentSeatOffsetsForSeat,
  getTableDiscardAlignmentTuningValues,
  TableDiscardAlignmentSeatOffsetKey,
} from './table-discard-alignment-tuning.js';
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

const DISCARD_TILE_LAYOUT_SCALE = 0.26;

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

export type SeatViewBasisXZ = {
  readonly towardCenter: Readonly<{ readonly x: number; readonly z: number }>;
  readonly towardSeat: Readonly<{ readonly x: number; readonly z: number }>;
  readonly playerRight: Readonly<{ readonly x: number; readonly z: number }>;
  readonly playerLeft: Readonly<{ readonly x: number; readonly z: number }>;
};

/**
 * Compass chamfer corner on the seat's bottom-left (max towardSeat and max playerLeft). See plan
 * left-adjacent chamfer when facing center: E→SW, S→SE, W→NE, N→NW.
 */
const DISCARD_POND_ANCHOR_CORNER_SIGN: readonly {
  readonly signX: number;
  readonly signZ: number;
}[] = [
  { signX: -1, signZ: 1 },
  { signX: 1, signZ: 1 },
  { signX: 1, signZ: -1 },
  { signX: -1, signZ: -1 },
];

/**
 * playerRight = towardCenter × worldUp (XZ). East → +X; discard column index grows along this axis.
 */
export function getSeatViewBasisXZ(seatPositionX: number, seatPositionZ: number): SeatViewBasisXZ {
  const seatAxisLength = Math.hypot(seatPositionX, seatPositionZ);
  if (seatAxisLength < 1e-6) {
    const towardSeat = { x: 0, z: 1 };
    const towardCenter = { x: 0, z: -1 };
    const playerRight = { x: 1, z: 0 };
    return {
      towardSeat,
      towardCenter,
      playerRight,
      playerLeft: { x: -1, z: 0 },
    };
  }
  const towardSeatX = seatPositionX / seatAxisLength;
  const towardSeatZ = seatPositionZ / seatAxisLength;
  const towardCenterX = -towardSeatX;
  const towardCenterZ = -towardSeatZ;
  const playerRightX = -towardCenterZ;
  const playerRightZ = towardCenterX;
  const playerRightLength = Math.hypot(playerRightX, playerRightZ);
  const playerRight = {
    x: playerRightX / playerRightLength,
    z: playerRightZ / playerRightLength,
  };
  return {
    towardSeat: { x: towardSeatX, z: towardSeatZ },
    towardCenter: { x: towardCenterX, z: towardCenterZ },
    playerRight,
    playerLeft: { x: -playerRight.x, z: -playerRight.z },
  };
}

export function getDiscardTileYawDegrees(seatPositionX: number, seatPositionZ: number): number {
  const toCenterX = -seatPositionX;
  const toCenterZ = -seatPositionZ;
  const toCenterLength = Math.hypot(toCenterX, toCenterZ);
  if (toCenterLength < 1e-6) {
    return 0;
  }
  const yawRadians = Math.atan2(toCenterX, toCenterZ);
  return (yawRadians * 180) / Math.PI + 180;
}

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
  seatIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): {
  readonly x: number;
  readonly z: number;
} {
  const cornerSign =
    DISCARD_POND_ANCHOR_CORNER_SIGN[seatIndex] ?? DISCARD_POND_ANCHOR_CORNER_SIGN[0]!;
  const chamfer = getCompassChamferedCornerWorldXZ(cornerSign.signX, cornerSign.signZ);
  const alignment = getTableDiscardAlignmentTuningValues();
  const seatOffsets = getTableDiscardAlignmentSeatOffsetsForSeat(seatIndex);
  const basis = getSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const seatOffsetX =
    seatOffsets[TableDiscardAlignmentSeatOffsetKey.AlongPlayerRight] * basis.playerRight.x +
    seatOffsets[TableDiscardAlignmentSeatOffsetKey.AlongTowardSeat] * basis.towardSeat.x;
  const seatOffsetZ =
    seatOffsets[TableDiscardAlignmentSeatOffsetKey.AlongPlayerRight] * basis.playerRight.z +
    seatOffsets[TableDiscardAlignmentSeatOffsetKey.AlongTowardSeat] * basis.towardSeat.z;
  return {
    x: chamfer.x + cornerSign.signX * alignment.gapAlongCornerSignX + seatOffsetX,
    z: chamfer.z + cornerSign.signZ * alignment.gapAlongCornerSignZ + seatOffsetZ,
  };
}

export function getDiscardTileTopLeftWorldXZ(
  seatIndex: number,
  discardIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): { readonly x: number; readonly z: number } {
  const basis = getSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const anchor = getDiscardPondAnchorWorldXZ(seatIndex, seatPositionX, seatPositionZ);
  const gridCell = getDiscardPondGridColumnRow(discardIndex);
  const column = gridCell.column;
  const row = gridCell.row;
  const columnPitch = getDiscardColumnPitchWorld();
  const rowPitch = getDiscardRowPitchWorld();
  return {
    x:
      anchor.x +
      basis.playerRight.x * (column * columnPitch) +
      basis.towardSeat.x * (row * rowPitch),
    z:
      anchor.z +
      basis.playerRight.z * (column * columnPitch) +
      basis.towardSeat.z * (row * rowPitch),
  };
}

export function getDiscardTileCenterWorldXZ(
  seatIndex: number,
  discardIndex: number,
  seatPositionX: number,
  seatPositionZ: number,
): { readonly x: number; readonly z: number } {
  const basis = getSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const topLeft = getDiscardTileTopLeftWorldXZ(
    seatIndex,
    discardIndex,
    seatPositionX,
    seatPositionZ,
  );
  const halfFootprintWidth = DISCARD_TILE_WORLD_WIDTH * 0.5;
  const halfFootprintDepth = DISCARD_TILE_WORLD_DEPTH * 0.5;
  return {
    x:
      topLeft.x +
      basis.playerRight.x * halfFootprintWidth +
      basis.towardSeat.x * halfFootprintDepth,
    z:
      topLeft.z +
      basis.playerRight.z * halfFootprintWidth +
      basis.towardSeat.z * halfFootprintDepth,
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

export function rotateYawXZ(
  localX: number,
  localZ: number,
  yawDegrees: number,
): {
  readonly x: number;
  readonly z: number;
} {
  const yawRadians = (yawDegrees * Math.PI) / 180;
  const cosine = Math.cos(yawRadians);
  const sine = Math.sin(yawRadians);
  return {
    x: cosine * localX + sine * localZ,
    z: -sine * localX + cosine * localZ,
  };
}

export function getDiscardPondTileLocalPosition(
  seatIndex: number,
  seatPosition: Vec3,
  discardIndex: number,
): Vec3 {
  const center = getDiscardTileCenterWorldXZ(
    seatIndex,
    discardIndex,
    seatPosition.x,
    seatPosition.z,
  );
  return new Vec3(
    center.x - seatPosition.x,
    TABLE_FELT_TOP_Y - seatPosition.y + DISCARD_TILE_FELT_SURFACE_CLEARANCE,
    center.z - seatPosition.z,
  );
}

/** Face-up on the felt; yaw rotates the footprint so the face front points toward center. */
export function getDiscardPondTileEulerAnglesForSeat(seatPosition: Vec3): Vec3 {
  const yawDegrees = getDiscardTileYawDegrees(seatPosition.x, seatPosition.z);
  return new Vec3(0, yawDegrees, 0);
}
