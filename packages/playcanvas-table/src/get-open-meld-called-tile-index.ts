import { COMPASS_SEAT_WORLD_POSITIONS } from './table-world-layout.js';
import { getTableSeatViewBasisXZ } from './table-seat-planar-geometry.js';

const OPEN_MELD_TILES_PER_SET = 3;

const NEAR_SIDE_BLEND_EPSILON = 1e-3;

/**
 * Index of the meld tile laid sideways — on the end nearest the discarder (0 or 2, or 1 across).
 */
export function getOpenMeldCalledTileIndex(
  ownerCompassSeatIndex: number,
  discarderCompassSeatIndex: number,
): number {
  if (
    ownerCompassSeatIndex < 0 ||
    ownerCompassSeatIndex >= COMPASS_SEAT_WORLD_POSITIONS.length ||
    discarderCompassSeatIndex < 0 ||
    discarderCompassSeatIndex >= COMPASS_SEAT_WORLD_POSITIONS.length
  ) {
    return 1;
  }
  const ownerSeat = COMPASS_SEAT_WORLD_POSITIONS[ownerCompassSeatIndex]!;
  const discarderSeat = COMPASS_SEAT_WORLD_POSITIONS[discarderCompassSeatIndex]!;
  const basis = getTableSeatViewBasisXZ(ownerSeat.x, ownerSeat.z);
  const deltaX = discarderSeat.x - ownerSeat.x;
  const deltaZ = discarderSeat.z - ownerSeat.z;
  const alongPlayerRight = deltaX * basis.playerRight.x + deltaZ * basis.playerRight.z;
  const alongTowardCenter = deltaX * basis.towardCenter.x + deltaZ * basis.towardCenter.z;
  const absRight = Math.abs(alongPlayerRight);
  const absCenter = Math.abs(alongTowardCenter);
  if (absRight + NEAR_SIDE_BLEND_EPSILON >= absCenter) {
    return alongPlayerRight > 0 ? OPEN_MELD_TILES_PER_SET - 1 : 0;
  }
  return 1;
}
