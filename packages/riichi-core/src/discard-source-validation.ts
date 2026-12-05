import { DiscardSource } from '@paifu/game-protocol';
import type { PlayerState } from './player-state.js';
import type { TileCode } from './tiles.js';
import { normalizeTile } from './tiles.js';

export function canOfferTsumogiriDiscard(player: PlayerState, tile: TileCode): boolean {
  return player.lastDrawnTile !== null && player.lastDrawnTile === tile;
}

export function canOfferTedashiDiscard(player: PlayerState, tile: TileCode): boolean {
  if (!player.concealed.some((handTile) => handTile === tile)) return false;
  if (player.lastDrawnTile === null) return true;
  if (tile !== player.lastDrawnTile) return true;
  return (
    player.concealed.filter((handTile) => normalizeTile(handTile) === normalizeTile(tile)).length >
    1
  );
}

export function validateDiscardSource(
  player: PlayerState,
  tile: TileCode,
  source: DiscardSource,
): string | null {
  if (!player.concealed.some((handTile) => handTile === tile)) return 'tile not in hand';
  if (source === DiscardSource.Tsumogiri) {
    if (!canOfferTsumogiriDiscard(player, tile)) return 'tsumogiri discard requires the drawn tile';
    return null;
  }
  if (!canOfferTedashiDiscard(player, tile)) return 'tedashi discard not valid for this tile';
  return null;
}

/** Remove one copy of `tile` from concealed, honoring tsumogiri vs tedashi when duplicates exist. */
export function removeDiscardedTile(
  player: PlayerState,
  tile: TileCode,
  source: DiscardSource,
): void {
  if (source === DiscardSource.Tsumogiri) {
    const drawn = player.lastDrawnTile;
    let index = -1;
    if (drawn !== null) {
      for (let scanIndex = player.concealed.length - 1; scanIndex >= 0; scanIndex--) {
        if (player.concealed[scanIndex] === drawn) {
          index = scanIndex;
          break;
        }
      }
    }
    if (index < 0) index = player.concealed.findIndex((handTile) => handTile === tile);
    player.concealed.splice(index, 1);
    return;
  }
  if (
    player.lastDrawnTile !== null &&
    tile === player.lastDrawnTile &&
    player.concealed.filter((handTile) => handTile === tile).length > 1
  ) {
    const index = player.concealed.findIndex((handTile) => handTile === tile);
    player.concealed.splice(index, 1);
    return;
  }
  const index = player.concealed.findIndex((handTile) => handTile === tile);
  player.concealed.splice(index, 1);
}
