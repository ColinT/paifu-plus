import type { TileId } from '@paifu/tiles';
import {
  getAgariTileCountsForHandTileIds,
  getKokushiPairTileIdForAgariCounts,
} from '../agari/agari-tile-counts.js';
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

  const handTileIds: TileId[] = [];
  for (const handTile of handTiles) {
    handTileIds.push(handTile.tileId);
  }
  const counts = getAgariTileCountsForHandTileIds(handTileIds);
  const kokushiMusouTileIds = getCanonicalKokushiMusouTileIdsForRuleset(ruleset);
  return getKokushiPairTileIdForAgariCounts(counts, kokushiMusouTileIds) !== null;
}
