import type { PlayerOpenMeld } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import type { AgariWinParams } from './agari-win-params.js';

export function getAgariHandTileIdsForPlayer(
  concealedTileIds: readonly TileId[],
  melds: readonly PlayerOpenMeld[],
  winParams: AgariWinParams,
): readonly TileId[] {
  const tileIds: TileId[] = [...concealedTileIds];
  if (!winParams.isTsumo) {
    tileIds.push(winParams.winningTileId);
  }
  for (const meld of melds) {
    for (const meldTile of meld.tiles) {
      tileIds.push(meldTile.tileId);
    }
  }
  return tileIds;
}
