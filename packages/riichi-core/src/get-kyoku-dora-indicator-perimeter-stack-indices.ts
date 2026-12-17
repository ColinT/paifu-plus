import type { TileId } from '@paifu/tiles';
import type { Wall } from './wall.js';

export function getKyokuDoraIndicatorPerimeterStackIndices(
  wall: Wall,
  doraIndicatorTileIds: readonly TileId[],
): readonly number[] {
  return doraIndicatorTileIds.map((tileId) => {
    const wallTile = wall.orderedTiles.find((entry) => entry.tileId === tileId);
    if (wallTile === undefined) {
      throw new Error(`dora indicator tile ${tileId} missing from wall`);
    }
    return wallTile.stackIndex;
  });
}
