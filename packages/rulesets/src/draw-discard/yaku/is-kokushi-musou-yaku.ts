import type { TileId } from '@paifu/tiles';
import { getPairs } from '../agari/get-pairs.js';
import { getCanonicalKokushiMusouTileIdsForRuleset } from '../agari/get-canonical-kokushi-musou-tile-ids.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { isOpenMeldHandTileExposure, type HandTile } from '../agari/hand-tile.js';

function getCanonicalTileIdsInHand(
  handTiles: readonly HandTile[],
  getAgariCanonicalTileId: (tileId: TileId) => TileId,
): ReadonlySet<TileId> {
  const canonicalTileIds = new Set<TileId>();
  for (const handTile of handTiles) {
    canonicalTileIds.add(getAgariCanonicalTileId(handTile.tileId));
  }
  return canonicalTileIds;
}

export function isKokushiMusouYaku(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
): boolean {
  for (const handTile of handTiles) {
    if (isOpenMeldHandTileExposure(handTile.exposure)) {
      return false;
    }
  }

  const canonicalKokushiMusouTileIds = getCanonicalKokushiMusouTileIdsForRuleset(ruleset);
  const kokushiMusouTileIdSet = new Set(canonicalKokushiMusouTileIds);
  const canonicalHandTileIds = getCanonicalTileIdsInHand(
    handTiles,
    ruleset.getAgariCanonicalTileId,
  );

  for (const canonicalHandTileId of canonicalHandTileIds) {
    if (!kokushiMusouTileIdSet.has(canonicalHandTileId)) {
      return false;
    }
  }

  const isAllKokushiMusouTilesPresent = canonicalKokushiMusouTileIds.every((kokushiMusouTileId) =>
    canonicalHandTileIds.has(kokushiMusouTileId),
  );
  if (!isAllKokushiMusouTilesPresent) {
    return false;
  }

  const pairs = getPairs(handTiles);
  return pairs.length === 1 && pairs.some((pair) => kokushiMusouTileIdSet.has(pair.tileId));
}
