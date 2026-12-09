import { Quat, Vec3 } from 'playcanvas';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
} from './table-seat-planar-geometry.js';
import { DISCARD_TILE_PITCH_ALONG_ROW } from './discard-pond-placement.js';
import {
  getSeatHandSlotOffsetAlongPlayerRight,
  getSeatHandTileFeltLocalY,
  getSeatHandTileLocalEulerAnglesForSeat,
} from './seat-hand-placement.js';
import {
  getTableSeatHandSeatTuningPlacement,
  getTableSeatHandTuningValues,
  TableSeatHandSeatTuningKey,
} from './table-seat-hand-tuning.js';
import { TableOpenMeldTileOrientation } from './table-view-model.js';

const OPEN_MELD_TILES_PER_SET = 3;

/** Gap between the concealed hand row and the nearest open meld (world units). */
const OPEN_MELD_GAP_BEYOND_HAND_ROW = DISCARD_TILE_PITCH_ALONG_ROW * 0.4;

/** Gap between consecutive open meld sets along the hand row. */
const OPEN_MELD_GAP_BETWEEN_SETS = DISCARD_TILE_PITCH_ALONG_ROW * 0.35;

/** Nudge open melds slightly toward the table center from the concealed hand row. */
const OPEN_MELD_EXTRA_OFFSET_TOWARD_CENTER = DISCARD_TILE_PITCH_ALONG_ROW * 0.15;

/** Extra local roll (degrees) when {@link TableOpenMeldTileOrientation.CalledSideways}. */
export const OPEN_MELD_CALLED_TILE_EXTRA_ROLL_DEGREES = 90;

export function getOpenMeldTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  compassSeatIndex: number,
  meldIndex: number,
  tileIndexInMeld: number,
  concealedLayoutSlotCount: number,
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const slotCount = Math.max(concealedLayoutSlotCount, 1);
  const isTsumoSlot = slotCount >= normalHandSize;
  const leftHandSlotIndex = Math.max(0, slotCount - 1);
  const leftHandAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
    leftHandSlotIndex,
    slotCount,
    isTsumoSlot,
  );
  const meldSetWidth = OPEN_MELD_TILES_PER_SET * DISCARD_TILE_PITCH_ALONG_ROW;
  const meldSetRightAlongPlayerRight =
    leftHandAlongPlayerRight -
    OPEN_MELD_GAP_BEYOND_HAND_ROW -
    meldIndex * (meldSetWidth + OPEN_MELD_GAP_BETWEEN_SETS);
  const tileAlongPlayerRight =
    meldSetRightAlongPlayerRight -
    (OPEN_MELD_TILES_PER_SET - 1 - tileIndexInMeld) * DISCARD_TILE_PITCH_ALONG_ROW;

  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const alongPlayerRight =
    tileAlongPlayerRight + seatTuning[TableSeatHandSeatTuningKey.AlongPlayerRight];
  const alongTowardSeat =
    handTuning.rowOffsetAlongTowardSeat +
    seatTuning[TableSeatHandSeatTuningKey.AlongTowardSeat] +
    OPEN_MELD_EXTRA_OFFSET_TOWARD_CENTER;
  const planarOffset = getPlanarWorldOffsetFromSeatBasis(basis, alongPlayerRight, alongTowardSeat);
  return {
    x: seatPositionX + planarOffset.x,
    z: seatPositionZ + planarOffset.z,
  };
}

export function getOpenMeldTileLocalPosition(
  seatPosition: Vec3,
  compassSeatIndex: number,
  meldIndex: number,
  tileIndexInMeld: number,
  concealedLayoutSlotCount: number,
  normalHandSize: number,
): Vec3 {
  const center = getOpenMeldTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    compassSeatIndex,
    meldIndex,
    tileIndexInMeld,
    concealedLayoutSlotCount,
    normalHandSize,
  );
  const feltLocalY = getSeatHandTileFeltLocalY(seatPosition, compassSeatIndex);
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
}

export function getOpenMeldTileLocalEulerAnglesForSeat(
  seatPosition: Vec3,
  compassSeatIndex: number,
  orientation: TableOpenMeldTileOrientation,
): Vec3 {
  const standing = getSeatHandTileLocalEulerAnglesForSeat(seatPosition, compassSeatIndex);
  if (orientation === TableOpenMeldTileOrientation.Standing) {
    return standing;
  }
  return new Vec3(standing.x, standing.y, standing.z + OPEN_MELD_CALLED_TILE_EXTRA_ROLL_DEGREES);
}

export function getOpenMeldTileQuaternionForSeat(
  seatPosition: Vec3,
  compassSeatIndex: number,
  orientation: TableOpenMeldTileOrientation,
): Quat {
  const euler = getOpenMeldTileLocalEulerAnglesForSeat(seatPosition, compassSeatIndex, orientation);
  return new Quat().setFromEulerAngles(euler.x, euler.y, euler.z);
}
