import type { TileId } from '@paifu/tiles';

/** An open-call meld's three tiles, and which one was taken from the discard. */
export type OrderedMeldTiles = {
  readonly tiles: readonly [TileId, TileId, TileId];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
};

/**
 * Places `calledTile` at `calledTileSlotIndex` and fills the remaining two slots with
 * `otherTiles`, in the order given. Shared by chi and pon — neither cares which meld kind it's
 * building, only where the called tile goes.
 */
export function getOrderedMeldTiles(
  calledTile: TileId,
  otherTiles: readonly [TileId, TileId],
  calledTileSlotIndex: number,
): OrderedMeldTiles {
  const tiles: TileId[] = [];
  let otherTileIndex = 0;
  for (let slotIndex = 0; slotIndex < 3; slotIndex += 1) {
    if (slotIndex === calledTileSlotIndex) {
      tiles.push(calledTile);
    } else {
      tiles.push(otherTiles[otherTileIndex]!);
      otherTileIndex += 1;
    }
  }
  return {
    tiles: [tiles[0]!, tiles[1]!, tiles[2]!],
    calledTileIndex: calledTileSlotIndex,
  };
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
