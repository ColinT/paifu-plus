import { ConcealedTileVisibility, MeldedTileOrigin, type MeldedTile } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';

/** Winning-hand reveal payloads show every tile face-up. */
export function getShownTileIdForHandEndMeldedTile(meldedTile: MeldedTile): TileId | null {
  if (meldedTile.origin === MeldedTileOrigin.FromHand) {
    if (meldedTile.concealedTile.kind === ConcealedTileVisibility.Shown) {
      return meldedTile.concealedTile.tileId;
    }
    return null;
  }
  return meldedTile.tileId;
}
