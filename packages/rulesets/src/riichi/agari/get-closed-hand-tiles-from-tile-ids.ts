import type { TileId } from '@paifu/tiles';
import { HandTileExposure, type ConcealedHandTile } from './hand-tile.js';

/** Test helper — every tile tagged closed (no win / meld metadata). */
export function getClosedHandTilesFromTileIds(
  tileIds: readonly TileId[],
): readonly ConcealedHandTile[] {
  return tileIds.map((tileId) => ({
    exposure: HandTileExposure.Closed,
    tileId,
  }));
}
