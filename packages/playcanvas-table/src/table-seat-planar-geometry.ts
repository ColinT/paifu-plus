/** World XZ unit vectors for a compass seat at the origin-facing table layout. */
export type TableSeatViewBasisXZ = {
  readonly towardCenter: Readonly<{ readonly x: number; readonly z: number }>;
  readonly towardSeat: Readonly<{ readonly x: number; readonly z: number }>;
  readonly playerRight: Readonly<{ readonly x: number; readonly z: number }>;
  readonly playerLeft: Readonly<{ readonly x: number; readonly z: number }>;
};

const RADIANS_TO_DEGREES = 180 / Math.PI;

const PLANAR_AXIS_EPSILON = 1e-6;

/**
 * Seat-centric axes on the felt plane: towardSeat from origin; playerRight = towardCenter × world +Y
 * (XZ). East at +Z yields playerRight +X.
 */
export function getTableSeatViewBasisXZ(
  seatPositionX: number,
  seatPositionZ: number,
): TableSeatViewBasisXZ {
  const seatAxisLength = Math.hypot(seatPositionX, seatPositionZ);
  if (seatAxisLength < PLANAR_AXIS_EPSILON) {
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

export function getPlanarWorldOffsetFromSeatBasis(
  basis: TableSeatViewBasisXZ,
  offsetAlongPlayerRight: number,
  offsetAlongTowardSeat: number,
): { readonly x: number; readonly z: number } {
  return {
    x: offsetAlongPlayerRight * basis.playerRight.x + offsetAlongTowardSeat * basis.towardSeat.x,
    z: offsetAlongPlayerRight * basis.playerRight.z + offsetAlongTowardSeat * basis.towardSeat.z,
  };
}

/**
 * PlayCanvas Y rotation (degrees) from a world XZ direction via `atan2(directionX, directionZ)`.
 */
export function getPlanarYawDegreesFromDirection(
  directionX: number,
  directionZ: number,
  yawOffsetDegrees: number,
  degenerateYawDegrees: number,
): number {
  const directionLength = Math.hypot(directionX, directionZ);
  if (directionLength < PLANAR_AXIS_EPSILON) {
    return degenerateYawDegrees;
  }
  const yawRadians = Math.atan2(directionX, directionZ);
  return yawRadians * RADIANS_TO_DEGREES + yawOffsetDegrees;
}

/** Entity yaw so a tile face at the seat faces toward table origin. */
export function getTableSeatYawDegreesFacingOrigin(
  seatPositionX: number,
  seatPositionZ: number,
): number {
  return getPlanarYawDegreesFromDirection(-seatPositionX, -seatPositionZ, 180, 0);
}

/** Rotate local XZ offsets by PlayCanvas entity yaw (degrees, Y axis). */
export function rotatePlanarXzByYawDegrees(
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
