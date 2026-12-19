import { getPairs } from '../agari/get-pairs.js';
import { getCanonicalKokushiMusouTileIdsForRuleset } from '../agari/get-canonical-kokushi-musou-tile-ids.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';

export function isKokushiMusouYaku(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
): boolean {
  for (const handTile of handTiles) {
    if (handTile.exposure === HandTileExposure.Open) {
      return false;
    }
  }

  const pairs = getPairs(handTiles);
  const canonicalKokushiMusouTileIds = getCanonicalKokushiMusouTileIdsForRuleset(ruleset);
  const kokushiMusouTileIdSet = new Set(canonicalKokushiMusouTileIds);

  const isPairValid =
    pairs.length === 1 && pairs.some((pair) => kokushiMusouTileIdSet.has(pair.tileId));

  const canonicalHandTileIds = handTiles.map((handTile) =>
    ruleset.getAgariCanonicalTileId(handTile.tileId),
  );
  const isAllKokushiMusouTilesPresent = canonicalKokushiMusouTileIds.every((kokushiMusouTileId) =>
    canonicalHandTileIds.includes(kokushiMusouTileId),
  );

  for (const canonicalHandTileId of canonicalHandTileIds) {
    if (!kokushiMusouTileIdSet.has(canonicalHandTileId)) {
      return false;
    }
  }

  return isPairValid && isAllKokushiMusouTilesPresent;
}
