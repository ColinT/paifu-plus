import type { TileId } from '@paifu/tiles';
import { HandTileExposure, type HandTile } from './hand-tile.js';

export function getClosedHandTilesFromTileIds(tileIds: readonly TileId[]): readonly HandTile[] {
  return tileIds.map((tileId) => ({
    exposure: HandTileExposure.Closed,
    tileId,
  }));
}
