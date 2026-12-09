import { Vec3 } from 'playcanvas';
import {
  getPlanarWorldOffsetFromSeatBasis,
  getTableSeatViewBasisXZ,
  getPlanarYawDegreesFromDirection,
} from './table-seat-planar-geometry.js';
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

/**
 * Standing hand tile: mesh face (+Y) pitched toward {@link towardSeat} so opponents see tile backs
 * toward the table center.
 */
export function getSeatHandTileEulerAnglesForSeat(
  seatPosition: Vec3,
  compassSeatIndex: number,
): Vec3 {
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  const seatTuning = getTableSeatHandSeatTuningPlacement(compassSeatIndex);
  const pitchOffset = seatTuning[TableSeatHandSeatTuningKey.PitchDegrees];
  const yawOffset = seatTuning[TableSeatHandSeatTuningKey.YawDegrees];
  const rollOffset = seatTuning[TableSeatHandSeatTuningKey.RollDegrees];
  const baseYawDegrees = getPlanarYawDegreesFromDirection(
    basis.towardSeat.x,
    basis.towardSeat.z,
    0,
    0,
  );
  return new Vec3(-90 + pitchOffset, baseYawDegrees + yawOffset, rollOffset);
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
  const feltLocalY =
    TABLE_FELT_TOP_Y -
    seatPosition.y +
    DISCARD_TILE_FELT_SURFACE_CLEARANCE +
    SEAT_HAND_TILE_WORLD_FACE_HEIGHT * 0.5;
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
}
