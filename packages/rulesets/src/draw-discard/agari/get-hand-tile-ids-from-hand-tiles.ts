import type { TileId } from '@paifu/tiles';
import type { HandTile } from './hand-tile.js';

export function getHandTileIdsFromHandTiles(handTiles: readonly HandTile[]): readonly TileId[] {
  const handTileIds: TileId[] = [];
  for (const handTile of handTiles) {
    handTileIds.push(handTile.tileId);
  }
  return handTileIds;
}
