import { Entity, Vec3 } from 'playcanvas';
import { OriginalSeat, ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/game-protocol';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import { getTableSeatViewBasisXZ } from './table-seat-planar-geometry.js';
import { TABLE_FELT_TOP_Y } from './tile-dimensions.js';

export const TABLE_CAMERA_FOV = 38;

const TABLE_CAMERA_DISTANCE_BEHIND_SEAT = 1.2;

const TABLE_CAMERA_HEIGHT_ABOVE_FELT = 5.4;

/** Pulls the look target toward center so the seated player's wall stays in the near field. */
const TABLE_CAMERA_LOOK_DISTANCE_TOWARD_CENTER_FROM_SEAT = 2.1;

export function getCompassSeatIndexForOriginalSeat(originalSeat: OriginalSeat | null): number {
  if (originalSeat === null) {
    return 0;
  }
  const seatIndex = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(originalSeat);
  return seatIndex >= 0 ? seatIndex : 0;
}

export function getTableCameraWorldPositionForCompassSeatIndex(seatIndex: number): Vec3 {
  const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  return new Vec3(
    seatPosition.x + basis.towardSeat.x * TABLE_CAMERA_DISTANCE_BEHIND_SEAT,
    TABLE_FELT_TOP_Y + TABLE_CAMERA_HEIGHT_ABOVE_FELT,
    seatPosition.z + basis.towardSeat.z * TABLE_CAMERA_DISTANCE_BEHIND_SEAT,
  );
}

export function getTableCameraLookAtForCompassSeatIndex(seatIndex: number): Vec3 {
  const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  return new Vec3(
    seatPosition.x + basis.towardCenter.x * TABLE_CAMERA_LOOK_DISTANCE_TOWARD_CENTER_FROM_SEAT,
    TABLE_FELT_TOP_Y,
    seatPosition.z + basis.towardCenter.z * TABLE_CAMERA_LOOK_DISTANCE_TOWARD_CENTER_FROM_SEAT,
  );
}

export function applyTableCameraFramingForCompassSeatIndex(
  camera: Entity,
  seatIndex: number,
): void {
  const position = getTableCameraWorldPositionForCompassSeatIndex(seatIndex);
  const lookAt = getTableCameraLookAtForCompassSeatIndex(seatIndex);
  camera.setPosition(position.x, position.y, position.z);
  camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
}
