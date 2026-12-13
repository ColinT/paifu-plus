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

/**
 * Every distinct pair (by value, not array position) of concealed tiles that would complete a
 * pon on `calledTile`. A hand holding three matching tiles where one is a red five (e.g.
 * `Man5, Man5, Man5Red`) can pon two different ways — with or without revealing the red five —
 * and each is a genuinely distinct choice the player must make, not an arbitrary pick.
 */
export function getPonTileCombinationsFromConcealed(
  concealed: readonly TileId[],
  calledTile: TileId,
): readonly (readonly [TileId, TileId])[] {
  const equivalentOptions = getPonEquivalentTileOptions(calledTile);
  const matchingConcealedTiles = concealed.filter((tile) => equivalentOptions.includes(tile));
  const combinations: (readonly [TileId, TileId])[] = [];
  const seenCombinationKeys = new Set<string>();
  for (let firstIndex = 0; firstIndex < matchingConcealedTiles.length; firstIndex += 1) {
    for (
      let secondIndex = firstIndex + 1;
      secondIndex < matchingConcealedTiles.length;
      secondIndex += 1
    ) {
      const pair: readonly [TileId, TileId] = [
        matchingConcealedTiles[firstIndex]!,
        matchingConcealedTiles[secondIndex]!,
      ];
      const combinationKey = `${pair[0]}\0${pair[1]}`;
      if (seenCombinationKeys.has(combinationKey)) {
        continue;
      }
      seenCombinationKeys.add(combinationKey);
      combinations.push(pair);
    }
  }
  return combinations;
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
