import type { PlayerOpenMeld } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import type { AgariWinParams } from './agari-win-params.js';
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

export function getAgariHandTilesForPlayer(
  concealedTileIds: readonly TileId[],
  melds: readonly PlayerOpenMeld[],
  winParams: AgariWinParams,
): readonly HandTile[] {
  const handTiles: HandTile[] = [];
  for (const tileId of concealedTileIds) {
    handTiles.push({
      exposure: getConcealedHandTileExposure(tileId, winParams.winningTileId, winParams.isTsumo),
      tileId,
    });
  }
  if (!winParams.isTsumo) {
    if (!concealedTileIds.includes(winParams.winningTileId)) {
      handTiles.push({
        exposure: HandTileExposure.Ron,
        tileId: winParams.winningTileId,
      });
    }
  }
  for (let meldIndex = 0; meldIndex < melds.length; meldIndex += 1) {
    const meld = melds[meldIndex]!;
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
