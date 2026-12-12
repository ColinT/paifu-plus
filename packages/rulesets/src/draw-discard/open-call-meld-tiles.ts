import { MeldedTileOrigin } from '@paifu/game-protocol';
import type { PlayerMeldedTile } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

/**
 * Places `calledTile` (already tagged {@link MeldedTileOrigin.FromDiscard}) at
 * `calledTileSlotIndex` and fills the remaining slots with `otherTiles`, tagging each as
 * {@link MeldedTileOrigin.FromHand}. Shared by chi and pon — neither cares which meld kind it's
 * building, only where the called tile goes.
 */
export function getOrderedMeldTiles(
  calledTile: PlayerMeldedTile,
  otherTiles: readonly TileId[],
  calledTileSlotIndex: number,
): readonly PlayerMeldedTile[] {
  const tiles: PlayerMeldedTile[] = [];
  let otherTileIndex = 0;
  const slotCount = otherTiles.length + 1;
  for (let slotIndex = 0; slotIndex < slotCount; slotIndex += 1) {
    if (slotIndex === calledTileSlotIndex) {
      tiles.push(calledTile);
    } else {
      tiles.push({ origin: MeldedTileOrigin.FromHand, tileId: otherTiles[otherTileIndex]! });
      otherTileIndex += 1;
    }
  }
  return tiles;
}

function removeOneTileCopy(concealed: TileId[], tile: TileId): void {
  const index = concealed.indexOf(tile);
  if (index < 0) {
    throw new Error('open call tile missing from concealed hand');
  }
  concealed.splice(index, 1);
}

/** Removes `tiles` from `concealed` one copy at a time — shared by chi and pon tile consumption. */
export function removeTilesFromConcealed(concealed: TileId[], tiles: readonly TileId[]): void {
  for (const tile of tiles) {
    removeOneTileCopy(concealed, tile);
  }
}
