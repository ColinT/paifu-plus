import { Entity, Vec3 } from 'playcanvas';
import { OriginalSeat, ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/game-protocol';
import { getCompassSeatWorldPosition } from './table-world-layout.js';
import { getTableSeatViewBasisXZ } from './table-seat-planar-geometry.js';
import { TABLE_FELT_TOP_Y } from './tile-dimensions.js';
import {
  getTableCameraTuningValues,
  TableCameraTuningKey,
  type TableCameraTuningValues,
} from './table-camera-tuning.js';

/** Camera frames `OriginalSeat.East`'s chair until a self seat is assigned. */
const DEFAULT_CAMERA_ORIGINAL_SEAT = ORIGINAL_SEATS_COMPASS_ORDER[0]!;

function getCameraOriginalSeat(selfOriginalSeat: OriginalSeat | null): OriginalSeat {
  return selfOriginalSeat ?? DEFAULT_CAMERA_ORIGINAL_SEAT;
}

export function getTableCameraWorldPositionForOriginalSeat(
  selfOriginalSeat: OriginalSeat | null,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): Vec3 {
  const seatPosition = getCompassSeatWorldPosition(getCameraOriginalSeat(selfOriginalSeat));
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  const distanceBehindSeat = tuning[TableCameraTuningKey.DistanceBehindSeat];
  return new Vec3(
    seatPosition.x + basis.towardSeat.x * distanceBehindSeat,
    TABLE_FELT_TOP_Y + tuning[TableCameraTuningKey.HeightAboveFelt],
    seatPosition.z + basis.towardSeat.z * distanceBehindSeat,
  );
}

export function getTableCameraLookAtForOriginalSeat(
  selfOriginalSeat: OriginalSeat | null,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): Vec3 {
  const seatPosition = getCompassSeatWorldPosition(getCameraOriginalSeat(selfOriginalSeat));
  const basis = getTableSeatViewBasisXZ(seatPosition.x, seatPosition.z);
  const lookDistance = tuning[TableCameraTuningKey.LookDistanceTowardCenterFromSeat];
  return new Vec3(
    seatPosition.x + basis.towardCenter.x * lookDistance,
    TABLE_FELT_TOP_Y,
    seatPosition.z + basis.towardCenter.z * lookDistance,
  );
}

export function setTableCameraFieldOfView(
  camera: Entity,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): void {
  const cameraComponent = camera.camera;
  if (cameraComponent === undefined) {
    return;
  }
  cameraComponent.fov = tuning[TableCameraTuningKey.FieldOfViewDegrees];
}

export function setTableCameraFramingForOriginalSeat(
  camera: Entity,
  selfOriginalSeat: OriginalSeat | null,
  tuning: TableCameraTuningValues = getTableCameraTuningValues(),
): void {
  setTableCameraFieldOfView(camera, tuning);
  const position = getTableCameraWorldPositionForOriginalSeat(selfOriginalSeat, tuning);
  const lookAt = getTableCameraLookAtForOriginalSeat(selfOriginalSeat, tuning);
  camera.setPosition(position.x, position.y, position.z);
  camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
}
