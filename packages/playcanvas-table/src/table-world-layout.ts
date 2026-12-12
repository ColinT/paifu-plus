import { Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';
import { TABLE_FELT_TOP_Y } from './tile-dimensions.js';
import { getCompassOrderIndexForOriginalSeat } from './original-seat-compass-order.js';

export {
  COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION,
  DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET,
  DISCARD_POND_TILES_PER_ROW,
  DISCARD_TILE_PITCH_ALONG_ROW,
  DISCARD_TILE_PITCH_BETWEEN_ROWS,
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
  TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT,
  getDiscardPondTileEulerAnglesForSeat,
  getDiscardPondTileLocalPosition,
} from './discard-pond-placement.js';

/** World-space felt square (PlayCanvas units); table mesh uses this as X/Z scale. */
export const TABLE_WORLD_EXTENT = 8;

export const TABLE_SURFACE_THICKNESS = 0.15;

export { TABLE_FELT_TOP_Y };

export {
  getTableCameraLookAtForOriginalSeat,
  getTableCameraWorldPositionForOriginalSeat,
} from './table-camera-framing.js';

/**
 * Compass seats: East, South, West, North (matches {@link ORIGINAL_SEATS_COMPASS_ORDER} index).
 * Camera sits on +Z looking toward origin — East at +Z matches the compass widget (self at bottom).
 */
export const COMPASS_SEAT_WORLD_POSITIONS: readonly Vec3[] = [
  new Vec3(0, 0.2, 3.15),
  new Vec3(3.15, 0.2, 0),
  new Vec3(0, 0.2, -3.15),
  new Vec3(-3.15, 0.2, 0),
];

/** World position of `originalSeat`'s compass chair — see {@link COMPASS_SEAT_WORLD_POSITIONS}. */
export function getCompassSeatWorldPosition(originalSeat: OriginalSeat): Vec3 {
  const index = getCompassOrderIndexForOriginalSeat(originalSeat);
  return COMPASS_SEAT_WORLD_POSITIONS[index]!;
}
