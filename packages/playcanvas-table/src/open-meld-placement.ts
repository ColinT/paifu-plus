import { Quat, Vec3 } from 'playcanvas';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
} from './table-seat-planar-geometry.js';
import {
  DISCARD_TILE_PITCH_ALONG_ROW,
  DISCARD_TILE_WORLD_DEPTH,
  getDiscardColumnPitchWorld,
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileFeltLocalY,
  getDiscardRowPitchWorld,
} from './discard-pond-placement.js';
import { getSeatHandSlotOffsetAlongPlayerRight } from './seat-hand-placement.js';
import {
  getTableSeatHandSeatTuningPlacement,
  getTableSeatHandTuningValues,
  TableSeatHandSeatTuningKey,
} from './table-seat-hand-tuning.js';
import { getTableOpenMeldTuningValues, TableOpenMeldTuningKey } from './table-open-meld-tuning.js';
import { TableOpenMeldTileOrientation } from './table-view-model.js';

const OPEN_MELD_TILES_PER_SET = 3;

const OPEN_MELD_GAP_BEYOND_HAND_ROW = DISCARD_TILE_PITCH_ALONG_ROW * 0.4;

const OPEN_MELD_GAP_BETWEEN_SETS = DISCARD_TILE_PITCH_ALONG_ROW * 0.35;

export const OPEN_MELD_CALLED_TILE_EXTRA_YAW_DEGREES = 90;

export function getOpenMeldTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  compassSeatIndex: number,
  meldIndex: number,
  tileIndexInMeld: number,
  concealedLayoutSlotCount: number,
  layoutReferenceSlotCount: number,
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const columnPitch = getDiscardColumnPitchWorld();
  const slotCount = Math.max(concealedLayoutSlotCount, 1);
  const isTsumoSlot = slotCount >= normalHandSize;
  const rightHandAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
    0,
    slotCount,
    isTsumoSlot,
    layoutReferenceSlotCount,
    normalHandSize,
  );
  const meldTuning = getTableOpenMeldTuningValues();
  const meldSetWidth = OPEN_MELD_TILES_PER_SET * columnPitch;
  const meldSetNearHandAlongPlayerRight =
    rightHandAlongPlayerRight +
    OPEN_MELD_GAP_BEYOND_HAND_ROW +
    meldIndex * (meldSetWidth + OPEN_MELD_GAP_BETWEEN_SETS) +
    meldTuning[TableOpenMeldTuningKey.AlongPlayerRight];
  const tileAlongPlayerRight = meldSetNearHandAlongPlayerRight + tileIndexInMeld * columnPitch;

  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const alongPlayerRight =
    tileAlongPlayerRight + seatTuning[TableSeatHandSeatTuningKey.AlongPlayerRight];
  const rowTowardSeatBackEdge =
    handTuning.rowOffsetAlongTowardSeat +
    seatTuning[TableSeatHandSeatTuningKey.AlongTowardSeat] +
    meldTuning[TableOpenMeldTuningKey.AlongTowardSeat];
  const rowPitch = getDiscardRowPitchWorld();
  const tileHalfDepthAlongTowardSeat = DISCARD_TILE_WORLD_DEPTH * 0.5;
  const alongTowardSeat = rowTowardSeatBackEdge + tileHalfDepthAlongTowardSeat;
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
  layoutReferenceSlotCount: number,
  normalHandSize: number,
): Vec3 {
  const center = getOpenMeldTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    compassSeatIndex,
    meldIndex,
    tileIndexInMeld,
    concealedLayoutSlotCount,
    layoutReferenceSlotCount,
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
