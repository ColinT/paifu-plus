import type { TileId } from '@paifu/riichi-core';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** All tile ids in the completed hand (concealed, open melds, and ron call when applicable). */
export function getAgariHandTileIds(context: AgariYakuContext): readonly TileId[] {
  const tileIds: TileId[] = [...context.player.concealedTileIds];
  if (context.extraWinningTileId !== null && !tileIds.includes(context.extraWinningTileId)) {
    tileIds.push(context.extraWinningTileId);
  }
  for (const meld of context.player.melds) {
    for (const meldTile of meld.tiles) {
      tileIds.push(meldTile.tileId);
    }
  }
  return tileIds;
}
