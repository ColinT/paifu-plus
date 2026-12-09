import { Quat, Vec3 } from 'playcanvas';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
} from './table-seat-planar-geometry.js';
import {
  DISCARD_TILE_PITCH_ALONG_ROW,
  getDiscardColumnPitchWorld,
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileFeltLocalY,
} from './discard-pond-placement.js';
import { getSeatHandSlotOffsetAlongPlayerRight } from './seat-hand-placement.js';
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

/** In-plane yaw added for the called discard tile (same face-up pose as pond tiles). */
export const OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES = 90;

export function getOpenMeldTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  compassSeatIndex: number,
  meldIndex: number,
  tileIndexInMeld: number,
  concealedLayoutSlotCount: number,
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const columnPitch = getDiscardColumnPitchWorld();
  const slotCount = Math.max(concealedLayoutSlotCount, 1);
  const isTsumoSlot = slotCount >= normalHandSize;
  const rightHandAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
    0,
    slotCount,
    isTsumoSlot,
  );
  const meldSetWidth = OPEN_MELD_TILES_PER_SET * columnPitch;
  const meldSetNearHandAlongPlayerRight =
    rightHandAlongPlayerRight +
    OPEN_MELD_GAP_BEYOND_HAND_ROW +
    meldIndex * (meldSetWidth + OPEN_MELD_GAP_BETWEEN_SETS);
  const tileAlongPlayerRight = meldSetNearHandAlongPlayerRight + tileIndexInMeld * columnPitch;

  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const alongPlayerRight =
    tileAlongPlayerRight + seatTuning[TableSeatHandSeatTuningKey.AlongPlayerRight];
  const alongTowardSeat =
    handTuning.rowOffsetAlongTowardSeat + seatTuning[TableSeatHandSeatTuningKey.AlongTowardSeat];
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
  return new Vec3(
    center.x - seatPosition.x,
    getDiscardPondTileFeltLocalY(seatPosition.y),
    center.z - seatPosition.z,
  );
}

export function getOpenMeldTileLocalEulerAnglesForSeat(
  seatPosition: Vec3,
  orientation: TableOpenMeldTileOrientation,
): Vec3 {
  const discardEuler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
  if (orientation === TableOpenMeldTileOrientation.FaceUp) {
    return discardEuler;
  }
  return new Vec3(
    discardEuler.x,
    discardEuler.y + OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES,
    discardEuler.z,
  );
}

export function getOpenMeldTileQuaternionForSeat(
  seatPosition: Vec3,
  orientation: TableOpenMeldTileOrientation,
): Quat {
  const euler = getOpenMeldTileLocalEulerAnglesForSeat(seatPosition, orientation);
  return new Quat().setFromEulerAngles(euler.x, euler.y, euler.z);
}
