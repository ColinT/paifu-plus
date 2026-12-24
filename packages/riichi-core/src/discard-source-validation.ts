import { DiscardSource } from '@paifu/game-protocol';
import type { PlayerState } from './player-state.js';
import type { TileId } from '@paifu/tiles';

export function isTsumogiriDiscardOffered(player: PlayerState, tileId: TileId): boolean {
  return player.lastDrawnTile !== null && player.lastDrawnTile === tileId;
}

export function isTedashiDiscardOffered(player: PlayerState, tileId: TileId): boolean {
  if (!player.concealedTileIds.some((handTileId) => handTileId === tileId)) return false;
  if (player.lastDrawnTile === null) return true;
  if (tileId !== player.lastDrawnTile) return true;
  return player.concealedTileIds.filter((handTileId) => handTileId === tileId).length > 1;
}

export function validateDiscardSource(
  player: PlayerState,
  tileId: TileId,
  source: DiscardSource,
): string | null {
  if (!player.concealedTileIds.some((handTileId) => handTileId === tileId))
    return 'tile not in hand';
  if (source === DiscardSource.Tsumogiri) {
    if (!isTsumogiriDiscardOffered(player, tileId))
      return 'tsumogiri discard requires the drawn tile';
    return null;
  }
  if (!isTedashiDiscardOffered(player, tileId)) return 'tedashi discard not valid for this tile';
  return null;
}

/** Remove one copy of `tileId` from concealed, honoring tsumogiri vs tedashi when duplicates exist. */
export function removeDiscardedTile(
  player: PlayerState,
  tileId: TileId,
  source: DiscardSource,
): void {
  if (source === DiscardSource.Tsumogiri) {
    const drawn = player.lastDrawnTile;
    let index = -1;
    if (drawn !== null) {
      for (let scanIndex = player.concealedTileIds.length - 1; scanIndex >= 0; scanIndex--) {
        if (player.concealedTileIds[scanIndex] === drawn) {
          index = scanIndex;
          break;
        }
      }
    }
    if (index < 0) index = player.concealedTileIds.findIndex((handTileId) => handTileId === tileId);
    player.concealedTileIds.splice(index, 1);
    return;
  }
  if (
    player.lastDrawnTile !== null &&
    tileId === player.lastDrawnTile &&
    player.concealedTileIds.filter((handTileId) => handTileId === tileId).length > 1
  ) {
    const index = player.concealedTileIds.findIndex((handTileId) => handTileId === tileId);
    player.concealedTileIds.splice(index, 1);
    return;
  }
  const index = player.concealedTileIds.findIndex((handTileId) => handTileId === tileId);
  player.concealedTileIds.splice(index, 1);
}
