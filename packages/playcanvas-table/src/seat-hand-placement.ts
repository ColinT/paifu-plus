import { Quat, Vec3 } from 'playcanvas';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
} from './table-seat-planar-geometry.js';
import { getDiscardPondTileEulerAnglesForSeat } from './discard-pond-placement.js';
import {
  DISCARD_TILE_FELT_SURFACE_CLEARANCE,
  HAND_TSUMO_SLOT_GAP_UNITS,
  TABLE_FELT_TOP_Y,
} from './tile-dimensions.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './discard-pond-placement.js';
import {
  getTableSeatHandSeatTuningPlacement,
  getTableSeatHandTuningValues,
  TableSeatHandSeatTuningKey,
} from './table-seat-hand-tuning.js';

/** Match discard-pond tile footprint scale on the felt. */
export const SEAT_HAND_TILE_WORLD_WIDTH = DISCARD_TILE_WORLD_WIDTH;

export const SEAT_HAND_TILE_WORLD_FACE_HEIGHT = DISCARD_TILE_WORLD_DEPTH;

export const SEAT_HAND_TILE_WORLD_THICKNESS = DISCARD_TILE_WORLD_THICKNESS;

export const SEAT_HAND_TILE_PITCH_ALONG_ROW = SEAT_HAND_TILE_WORLD_WIDTH;

export function getSeatHandTilePitchAlongRow(): number {
  return SEAT_HAND_TILE_PITCH_ALONG_ROW;
}

/** PlayCanvas local euler (degrees) for a standing opponent hand tile under the seat anchor. */
export function getSeatHandTileLocalEulerAnglesForSeat(
  seatPosition: Vec3,
  compassSeatIndex: number,
): Vec3 {
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const discardEuler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
  return new Vec3(
    seatTuning[TableSeatHandSeatTuningKey.StandingPitchDegrees] + discardEuler.x,
    discardEuler.y + seatTuning[TableSeatHandSeatTuningKey.YawOffsetFromDiscardPondDegrees],
    seatTuning[TableSeatHandSeatTuningKey.RollDegrees] + discardEuler.z,
  );
}

export function getSeatHandTileQuaternionForSeat(
  seatPosition: Vec3,
  compassSeatIndex: number,
): Quat {
  const euler = getSeatHandTileLocalEulerAnglesForSeat(seatPosition, compassSeatIndex);
  return new Quat().setFromEulerAngles(euler.x, euler.y, euler.z);
}

/**
 * Lowest local Y among box corners after rotation; mesh sits on y ∈ [0, face height] with X/Z centered.
 */
export function getSeatHandTileLowestLocalYAfterRotation(rotation: Quat): number {
  const halfWidth = SEAT_HAND_TILE_WORLD_WIDTH * 0.5;
  const halfDepth = SEAT_HAND_TILE_WORLD_FACE_HEIGHT * 0.5;
  const meshVerticalExtent = SEAT_HAND_TILE_WORLD_THICKNESS;
  const corner = new Vec3();
  const rotated = new Vec3();
  let lowestY = Number.POSITIVE_INFINITY;
  const heightLevels = [0, meshVerticalExtent];
  const horizontalSigns: readonly (readonly [number, number])[] = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const height of heightLevels) {
    for (const [signX, signZ] of horizontalSigns) {
      corner.set(signX * halfWidth, height, signZ * halfDepth);
      rotation.transformVector(corner, rotated);
      if (rotated.y < lowestY) {
        lowestY = rotated.y;
      }
    }
  }
  return lowestY;
}

export function getSeatHandTileFeltLocalY(seatPosition: Vec3, compassSeatIndex: number): number {
  const rotation = getSeatHandTileQuaternionForSeat(seatPosition, compassSeatIndex);
  const lowestLocalY = getSeatHandTileLowestLocalYAfterRotation(rotation);
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const feltLocalYOffset = seatTuning[TableSeatHandSeatTuningKey.FeltLocalYOffset];
  return (
    TABLE_FELT_TOP_Y -
    seatPosition.y +
    DISCARD_TILE_FELT_SURFACE_CLEARANCE -
    lowestLocalY +
    feltLocalYOffset
  );
}

function getSeatHandSlotOffsetAlongPlayerRight(
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
): number {
  const pitch = getSeatHandTilePitchAlongRow();
  const tsumoGap = HAND_TSUMO_SLOT_GAP_UNITS * 0.26;
  let span = slotCount * pitch;
  if (isTsumoSlot && slotCount > 1) {
    span += tsumoGap;
  }
  const rightEndOffset = span * 0.5 - pitch * 0.5;
  let offset = rightEndOffset - slotIndex * pitch;
  if (isTsumoSlot && slotIndex === slotCount - 1) {
    offset += tsumoGap * 0.5;
  } else if (isTsumoSlot && slotIndex < slotCount - 1) {
    offset -= tsumoGap * 0.5;
  }
  return offset;
}

export function getSeatHandTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  compassSeatIndex: number,
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
): { readonly x: number; readonly z: number } {
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const alongPlayerRight =
    getSeatHandSlotOffsetAlongPlayerRight(slotIndex, slotCount, isTsumoSlot) +
    seatTuning[TableSeatHandSeatTuningKey.AlongPlayerRight];
  const alongTowardSeat =
    handTuning.rowOffsetAlongTowardSeat + seatTuning[TableSeatHandSeatTuningKey.AlongTowardSeat];
  const planarOffset = getPlanarWorldOffsetFromSeatBasis(basis, alongPlayerRight, alongTowardSeat);
  return {
    x: seatPositionX + planarOffset.x,
    z: seatPositionZ + planarOffset.z,
  };
}

export function getSeatHandTileLocalPosition(
  seatPosition: Vec3,
  compassSeatIndex: number,
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
): Vec3 {
  const center = getSeatHandTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    compassSeatIndex,
    slotIndex,
    slotCount,
    isTsumoSlot,
  );
  const feltLocalY = getSeatHandTileFeltLocalY(seatPosition, compassSeatIndex);
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
}
