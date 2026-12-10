import { TileId } from '@paifu/tiles';

/**
 * Tiles that count as the same triplet value for pon purposes, explicitly enumerated rather than
 * derived by rank. Only the three numbered red fives have a second option — everything else
 * (including honors and every other number) only ever matches itself.
 */
const PON_EQUIVALENT_TILE_OPTIONS: readonly (readonly TileId[])[] = [
  [TileId.Man5, TileId.Man5Red],
  [TileId.Pin5, TileId.Pin5Red],
  [TileId.Sou5, TileId.Sou5Red],
];

function getPonEquivalentTileOptions(tile: TileId): readonly TileId[] {
  return PON_EQUIVALENT_TILE_OPTIONS.find((options) => options.includes(tile)) ?? [tile];
}

/** The two concealed tiles (by exact id) that would complete a pon on `calledTile`, if any. */
export function getPonTilesFromConcealed(
  concealed: readonly TileId[],
  calledTile: TileId,
): readonly [TileId, TileId] | null {
  const equivalentOptions = getPonEquivalentTileOptions(calledTile);
  const matchingConcealedTiles = concealed.filter((tile) => equivalentOptions.includes(tile));
  if (matchingConcealedTiles.length < 2) {
    return null;
  }
  return [matchingConcealedTiles[0]!, matchingConcealedTiles[1]!];
}

export type OrderedPonMeldTiles = {
  readonly tiles: readonly [TileId, TileId, TileId];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
};

/**
 * Places `calledTile` at `calledTileSlotIndex` (chosen by the discarder's seat relative to the
 * caller — see `getCalledTileSlotIndexForSeatRelation`) and fills the remaining two slots with
 * `concealedPair`.
 */
export function getOrderedPonMeldTiles(
  calledTile: TileId,
  concealedPair: readonly [TileId, TileId],
  calledTileSlotIndex: number,
): OrderedPonMeldTiles {
  const otherTiles = [concealedPair[0], concealedPair[1]];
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

/** Called tile placed after `concealedPair`, for rulesets that don't position pon tiles specially. */
export function getUnorderedPonMeldTiles(
  calledTile: TileId,
  concealedPair: readonly [TileId, TileId],
): OrderedPonMeldTiles {
  return {
    tiles: [concealedPair[0], concealedPair[1], calledTile],
    calledTileIndex: 2,
  };
}
