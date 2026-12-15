import { TileId } from '@paifu/tiles';
import { getTileEquivalentOptions } from './tile-equivalence.js';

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
  const equivalentOptions = getTileEquivalentOptions(calledTile);
  const matchingConcealedTiles = concealed.filter((tile) => equivalentOptions.includes(tile));
  const combinations: (readonly [TileId, TileId])[] = [];
  const seenCombinationKeys = new Set<string>();
  for (const [firstIndex, firstTile] of matchingConcealedTiles.entries()) {
    for (const secondTile of matchingConcealedTiles.slice(firstIndex + 1)) {
      const pair: readonly [TileId, TileId] = [firstTile, secondTile];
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
