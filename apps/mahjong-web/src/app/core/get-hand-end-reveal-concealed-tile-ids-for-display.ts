import type { HandEndWinReveal } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { getShownTileIdForHandEndMeldedTile } from './get-shown-tile-id-for-hand-end-melded-tile.js';

function isWinningTileShownInRevealMelds(reveal: HandEndWinReveal): boolean {
  for (const meld of reveal.melds) {
    for (const meldedTile of meld.tiles) {
      const tileId = getShownTileIdForHandEndMeldedTile(meldedTile);
      if (tileId === reveal.winningTileId) {
        return true;
      }
    }
  }
  return false;
}

/** Kernel concealed omits the called tile on ron; append it for a full 14-tile row. */
export function getHandEndRevealConcealedTileIdsForDisplay(
  reveal: HandEndWinReveal,
): readonly TileId[] {
  if (reveal.isWinningTileFromDraw) {
    return reveal.concealedTileIds;
  }
  if (
    reveal.concealedTileIds.includes(reveal.winningTileId) ||
    isWinningTileShownInRevealMelds(reveal)
  ) {
    return reveal.concealedTileIds;
  }
  return [...reveal.concealedTileIds, reveal.winningTileId];
}

export function isHandEndRevealRonTileSlotIndex(
  reveal: HandEndWinReveal,
  tileIndex: number,
  displayTileIds: readonly TileId[],
): boolean {
  if (reveal.isWinningTileFromDraw) {
    return false;
  }
  const tileId = displayTileIds[tileIndex];
  return tileId === reveal.winningTileId && tileIndex === displayTileIds.length - 1;
}
