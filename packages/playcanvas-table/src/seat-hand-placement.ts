import { Quat, Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';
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
  DISCARD_TILE_LAYOUT_SCALE,
  DISCARD_TILE_PITCH_ALONG_ROW,
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
} from './discard-pond-placement.js';
import {
  getTableSeatHandSeatTuningPlacement,
  getTableSeatHandTuningValues,
  TableSeatHandSeatTuningKey,
} from './table-seat-hand-tuning.js';

/** Extra gap before the tsumo slot in world units (same scale as {@link DISCARD_TILE_LAYOUT_SCALE}). */
export const SEAT_HAND_TSUMO_SLOT_GAP_WORLD = HAND_TSUMO_SLOT_GAP_UNITS * DISCARD_TILE_LAYOUT_SCALE;

/** Opponent hands reuse {@link createSharedDiscardPondTileMeshes}; bounds use that footprint. */
const SEAT_HAND_TILE_HALF_WIDTH = DISCARD_TILE_WORLD_WIDTH / 2;

const SEAT_HAND_TILE_HALF_FACE_DEPTH = DISCARD_TILE_WORLD_DEPTH / 2;

/** Local mesh sits on this Y at the felt-contact edge before rotation. */
const SEAT_HAND_TILE_MESH_BOTTOM_LOCAL_Y = 0;

const SEAT_HAND_TILE_MESH_TOP_LOCAL_Y = DISCARD_TILE_WORLD_THICKNESS;

const SEAT_HAND_TILE_BOUNDING_BOX_XZ_SIGN_PAIRS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

/** PlayCanvas local euler (degrees) for a standing opponent hand tile under the seat anchor. */
export function getSeatHandTileLocalEulerAnglesForSeat(
  seatPosition: Vec3,
  originalSeat: OriginalSeat,
): Vec3 {
  const seatTuning = getTableSeatHandSeatTuningPlacement(originalSeat);
  const discardEuler = getDiscardPondTileEulerAnglesForSeat(seatPosition);
  return new Vec3(
    seatTuning[TableSeatHandSeatTuningKey.StandingPitchDegrees] + discardEuler.x,
    discardEuler.y + seatTuning[TableSeatHandSeatTuningKey.YawOffsetFromDiscardPondDegrees],
    seatTuning[TableSeatHandSeatTuningKey.RollDegrees] + discardEuler.z,
  );
}

export function getSeatHandTileQuaternionForSeat(
  seatPosition: Vec3,
  originalSeat: OriginalSeat,
): Quat {
  const euler = getSeatHandTileLocalEulerAnglesForSeat(seatPosition, originalSeat);
  return new Quat().setFromEulerAngles(euler.x, euler.y, euler.z);
}

/**
 * Lowest local Y among box corners after rotation; mesh sits on y ∈ [0, face height] with X/Z centered.
 */
export function getSeatHandTileLowestLocalYAfterRotation(rotation: Quat): number {
  const corner = new Vec3();
  const rotated = new Vec3();
  let lowestY = Number.POSITIVE_INFINITY;
  const heightLevels = [SEAT_HAND_TILE_MESH_BOTTOM_LOCAL_Y, SEAT_HAND_TILE_MESH_TOP_LOCAL_Y];
  for (const height of heightLevels) {
    for (const [signX, signZ] of SEAT_HAND_TILE_BOUNDING_BOX_XZ_SIGN_PAIRS) {
      corner.set(signX * SEAT_HAND_TILE_HALF_WIDTH, height, signZ * SEAT_HAND_TILE_HALF_FACE_DEPTH);
      rotation.transformVector(corner, rotated);
      if (rotated.y < lowestY) {
        lowestY = rotated.y;
      }
    }
  }
  return lowestY;
}

export function getSeatHandTileFeltLocalY(seatPosition: Vec3, originalSeat: OriginalSeat): number {
  const rotation = getSeatHandTileQuaternionForSeat(seatPosition, originalSeat);
  const lowestLocalY = getSeatHandTileLowestLocalYAfterRotation(rotation);
  const seatTuning = getTableSeatHandSeatTuningPlacement(originalSeat);
  const feltLocalYOffset = seatTuning[TableSeatHandSeatTuningKey.FeltLocalYOffset];
  return (
    TABLE_FELT_TOP_Y -
    seatPosition.y +
    DISCARD_TILE_FELT_SURFACE_CLEARANCE -
    lowestLocalY +
    feltLocalYOffset
  );
}

function getSeatHandRowRightEndCenterOffset(rowSpan: number, slotPitch: number): number {
  return (rowSpan - slotPitch) / 2;
}

function getSeatHandSlotOffsetAlongPlayerRightCentered(
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
): number {
  const slotPitch = DISCARD_TILE_PITCH_ALONG_ROW;
  const tsumoGapWorld = isTsumoSlot ? SEAT_HAND_TSUMO_SLOT_GAP_WORLD : 0;
  let rowSpan = slotCount * slotPitch;
  if (isTsumoSlot && slotCount > 1) {
    rowSpan += tsumoGapWorld;
  }
  const rightEndCenterOffset = getSeatHandRowRightEndCenterOffset(rowSpan, slotPitch);
  let offset = rightEndCenterOffset - slotIndex * slotPitch;
  if (isTsumoSlot && slotCount > 1) {
    const halfTsumoGapWorld = tsumoGapWorld / 2;
    if (slotIndex === slotCount - 1) {
      offset += halfTsumoGapWorld;
    } else {
      offset -= halfTsumoGapWorld;
    }
  }
  return offset;
}

/** Anchor is always a full `normalHandSize`-slot layout with its own tsumo gap. */
export function getSeatHandLeftAnchorAlongPlayerRight(normalHandSize: number): number {
  return getSeatHandSlotOffsetAlongPlayerRightCentered(normalHandSize - 1, normalHandSize, true);
}

/**
 * Player-left edge (slot 0) stays fixed at the full-hand anchor; the row grows toward
 * player-right as more tiles are held, with the newest (tsumo) slot — the last index — ending up
 * furthest player-right, separated by a gap, matching the 2D hand UI convention.
 */
export function getSeatHandSlotOffsetAlongPlayerRight(
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
  normalHandSize: number,
): number {
  const slotPitch = DISCARD_TILE_PITCH_ALONG_ROW;
  const leftAnchor = getSeatHandLeftAnchorAlongPlayerRight(normalHandSize);
  let offset = leftAnchor + slotIndex * slotPitch;
  if (isTsumoSlot && slotCount > 1) {
    const halfTsumoGapWorld = SEAT_HAND_TSUMO_SLOT_GAP_WORLD / 2;
    if (slotIndex === slotCount - 1) {
      offset += halfTsumoGapWorld;
    } else {
      offset -= halfTsumoGapWorld;
    }
  }
  return offset;
}

export function getSeatHandTileCenterWorldXZ(
  seatPositionX: number,
  seatPositionZ: number,
  originalSeat: OriginalSeat,
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
  normalHandSize: number,
): { readonly x: number; readonly z: number } {
  const basis = getTableSeatViewBasisXZ(seatPositionX, seatPositionZ);
  const handTuning = getTableSeatHandTuningValues();
  const seatTuning = getTableSeatHandSeatTuningPlacement(originalSeat);
  const alongPlayerRight =
    getSeatHandSlotOffsetAlongPlayerRight(slotIndex, slotCount, isTsumoSlot, normalHandSize) +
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
  originalSeat: OriginalSeat,
  slotIndex: number,
  slotCount: number,
  isTsumoSlot: boolean,
  normalHandSize: number,
): Vec3 {
  const center = getSeatHandTileCenterWorldXZ(
    seatPosition.x,
    seatPosition.z,
    originalSeat,
    slotIndex,
    slotCount,
    isTsumoSlot,
    normalHandSize,
  );
  const feltLocalY = getSeatHandTileFeltLocalY(seatPosition, originalSeat);
  return new Vec3(center.x - seatPosition.x, feltLocalY, center.z - seatPosition.z);
}
