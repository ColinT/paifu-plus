import { MeldedTileOrigin } from '@paifu/game-protocol';
import type { PlayerMeldedTile, TileCatalog } from '@paifu/riichi-core';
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

/**
 * Pon's three tiles share a rank, so there is no rank order to place them in the way a chi's
 * three different ranks can — but they are not necessarily visually identical (a red five sorts
 * differently from a plain five). Order by the ruleset's own tile catalog so that ordering is a
 * property of the tile itself, not of which copy happened to be the discarder's called tile.
 */
export function getCatalogOrderedPonMeldTiles(
  catalog: TileCatalog,
  calledTile: PlayerMeldedTile,
  otherTiles: readonly [TileId, TileId],
): readonly PlayerMeldedTile[] {
  const meldedTiles: PlayerMeldedTile[] = [
    calledTile,
    ...otherTiles.map((tileId): PlayerMeldedTile => ({
      origin: MeldedTileOrigin.FromHand,
      tileId,
    })),
  ];
  return meldedTiles.slice().sort((left, right) => catalog.compare(left.tileId, right.tileId));
}
