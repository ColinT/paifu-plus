import { ConcealedTileVisibility, type ConcealedTileWire } from '@paifu/game-protocol';
import type { OriginalSeat } from './seats/original-seat.js';
import { getWallDeadWallSegmentTiles, type Wall } from './wall.js';

/**
 * Per-viewer dead-wall slots for `match_snapshot.kyoku`. Only tiles flipped face-up on the
 * physical wall (`isConcealed: false`, dora / kan-dora indicators) are {@link ConcealedTileVisibility.Shown};
 * rinshan tiles a player drew appear in their own `hand.concealed`, not here.
 */
export function getKyokuDeadWallTilesForViewer(
  wall: Wall,
  deadWallTileCount: number,
  _viewerOriginalSeat: OriginalSeat | null,
): ConcealedTileWire[] {
  return getWallDeadWallSegmentTiles(wall, deadWallTileCount).map((wallTile) => {
    if (wallTile.isConcealed) {
      return { kind: ConcealedTileVisibility.Hidden };
    }
    return { kind: ConcealedTileVisibility.Shown, tileId: wallTile.tileId };
  });
}
