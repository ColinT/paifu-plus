import type { TileId } from '@paifu/tiles';
import { getPairs } from '../agari/get-pairs.js';
import { getCanonicalKokushiMusouTileIdsForAgariScoring } from '../agari/get-canonical-kokushi-musou-tile-ids.js';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';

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
  agariScoring: DrawDiscardAgariScoringPolicy,
): boolean {
  for (const handTile of handTiles) {
    if (handTile.exposure === HandTileExposure.Open) {
      return false;
    }
  }

  const canonicalKokushiMusouTileIds = getCanonicalKokushiMusouTileIdsForAgariScoring(agariScoring);
  const kokushiMusouTileIdSet = new Set(canonicalKokushiMusouTileIds);
  const canonicalHandTileIds = getCanonicalTileIdsInHand(
    handTiles,
    agariScoring.getAgariCanonicalTileId,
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
  const isPairValid = pairs.length === 1 && kokushiMusouTileIdSet.has(pairs[0]!.tileId);
  return isPairValid;
}
