import { Entity, Vec3 } from 'playcanvas';
import { OriginalSeat, ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/game-protocol';
import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import { getTableSeatViewBasisXZ } from './table-seat-planar-geometry.js';
import { TABLE_FELT_TOP_Y } from './tile-dimensions.js';
import {
  getTableCameraTuningValues,
  TableCameraTuningKey,
  type TableCameraTuningValues,
} from './table-camera-tuning.js';

export function getCompassSeatIndexForOriginalSeat(originalSeat: OriginalSeat | null): number {
  if (originalSeat === null) {
    return 0;
  }
  const seatIndex = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(originalSeat);
  return seatIndex >= 0 ? seatIndex : 0;
}

export function getTableCameraWorldPositionForCompassSeatIndex(
  seatIndex: number,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): Vec3 {
  const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  const distanceBehindSeat = tuning[TableCameraTuningKey.DistanceBehindSeat];
  return new Vec3(
    seatPosition.x + basis.towardSeat.x * distanceBehindSeat,
    TABLE_FELT_TOP_Y + tuning[TableCameraTuningKey.HeightAboveFelt],
    seatPosition.z + basis.towardSeat.z * distanceBehindSeat,
  );
}

export function getTableCameraLookAtForCompassSeatIndex(
  seatIndex: number,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): Vec3 {
  const seatPosition = COMPASS_SEAT_WORLD_POSITIONS[seatIndex] ?? COMPASS_SEAT_WORLD_POSITIONS[0]!;
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  const lookDistance = tuning[TableCameraTuningKey.LookDistanceTowardCenterFromSeat];
  return new Vec3(
    seatPosition.x + basis.towardCenter.x * lookDistance,
    TABLE_FELT_TOP_Y,
    seatPosition.z + basis.towardCenter.z * lookDistance,
  );
}

export function applyTableCameraFieldOfView(
  camera: Entity,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): void {
  const cameraComponent = camera.camera;
  if (cameraComponent === undefined) {
    return;
  }
  cameraComponent.fov = tuning[TableCameraTuningKey.FieldOfViewDegrees];
}

export function applyTableCameraFramingForCompassSeatIndex(
  camera: Entity,
  seatIndex: number,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): void {
  applyTableCameraFieldOfView(camera, tuning);
  const position = getTableCameraWorldPositionForCompassSeatIndex(seatIndex, tuning);
  const lookAt = getTableCameraLookAtForCompassSeatIndex(seatIndex, tuning);
  camera.setPosition(position.x, position.y, position.z);
  camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
}
