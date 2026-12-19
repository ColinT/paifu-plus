import type { TileId } from '@paifu/tiles';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { HandTileExposure, type HandTile } from './hand-tile.js';

function getConcealedHandTileExposure(
  tileId: TileId,
  winningTileId: TileId,
  isTsumo: boolean,
): HandTileExposure.Closed | HandTileExposure.Ron | HandTileExposure.Tsumo {
  if (tileId !== winningTileId) {
    return HandTileExposure.Closed;
  }
  return isTsumo ? HandTileExposure.Tsumo : HandTileExposure.Ron;
}

export function getAgariHandTilesForContext(context: AgariYakuContext): readonly HandTile[] {
  const handTiles: HandTile[] = [];
  for (const tileId of context.player.concealedTileIds) {
    handTiles.push({
      exposure: getConcealedHandTileExposure(tileId, context.winningTileId, context.isTsumo),
      tileId,
    });
  }
  if (!context.isTsumo) {
    if (!context.player.concealedTileIds.includes(context.winningTileId)) {
      handTiles.push({
        exposure: HandTileExposure.Ron,
        tileId: context.winningTileId,
      });
    }
  }
  for (let meldIndex = 0; meldIndex < context.player.melds.length; meldIndex += 1) {
    const meld = context.player.melds[meldIndex]!;
    for (const meldTile of meld.tiles) {
      handTiles.push({
        exposure: HandTileExposure.Open,
        tileId: meldTile.tileId,
        meldIndex,
      });
    }
  }
  return handTiles;
}
