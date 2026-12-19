import type { PlayerOpenMeld } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

export function getAgariHandTileIdsForPlayer(
  concealedTileIds: readonly TileId[],
  extraWinningTileId: TileId | null,
  melds: readonly PlayerOpenMeld[],
): readonly TileId[] {
  const tileIds: TileId[] = [...concealedTileIds];
  if (extraWinningTileId !== null && !tileIds.includes(extraWinningTileId)) {
    tileIds.push(extraWinningTileId);
  }
  for (const meld of melds) {
    for (const meldTile of meld.tiles) {
      tileIds.push(meldTile.tileId);
    }
  }
  return tileIds;
}
