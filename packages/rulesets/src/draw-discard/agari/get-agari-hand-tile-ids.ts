import type { TileId } from '@paifu/tiles';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function getAgariHandTileIdsForContext(context: AgariYakuContext): readonly TileId[] {
  const tileIds: TileId[] = [...context.player.concealedTileIds];
  if (!context.isTsumo) {
    tileIds.push(context.winningTileId);
  }
  for (const meld of context.player.melds) {
    for (const meldTile of meld.tiles) {
      tileIds.push(meldTile.tileId);
    }
  }
  return tileIds;
}
