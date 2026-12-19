import { MeldedTileOrigin } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  type KyokuState,
  type OriginalSeat,
  type TileId,
} from '@paifu/riichi-core';

/** Pond discards plus tiles opponents called off this seat's pond this kyoku. */
export function getPlayerHandDiscardTileIdsForFuriten(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
): readonly TileId[] {
  const tileIds: TileId[] = [];
  for (const pondDiscard of kyoku.players[originalSeat].discards) {
    tileIds.push(pondDiscard.tileId);
  }
  for (const otherSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    if (otherSeat === originalSeat) {
      continue;
    }
    for (const meld of kyoku.players[otherSeat].melds) {
      for (const meldTile of meld.tiles) {
        if (
          meldTile.origin === MeldedTileOrigin.FromDiscard &&
          meldTile.fromOriginalSeat === originalSeat
        ) {
          tileIds.push(meldTile.tileId);
        }
      }
    }
  }
  return tileIds;
}
