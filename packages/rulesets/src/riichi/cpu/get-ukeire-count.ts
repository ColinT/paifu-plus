import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
} from '../agari/agari-canonical-tile-id.js';
import { cloneAgariTileCounts } from './clone-agari-tile-counts.js';
import { getShantenFromAgariCounts } from './get-shanten-from-agari-counts.js';

export function getUkeireCountForThirteenTileCounts(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
  ruleset: MatchRuleset,
  unseenByCanonicalTileId: Map<TileId, number>,
): number {
  const baseShanten = getShantenFromAgariCounts(counts, meldCount, isChiitoitsuEnabled, ruleset);
  let ukeire = 0;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const unseen = unseenByCanonicalTileId.get(canonicalTileId) ?? 0;
    if (unseen <= 0) {
      continue;
    }
    const working = cloneAgariTileCounts(counts);
    addTileToAgariCounts(working, canonicalTileId, ruleset.getAgariCanonicalTileId);
    const nextShanten = getShantenFromAgariCounts(working, meldCount, isChiitoitsuEnabled, ruleset);
    if (nextShanten < baseShanten) {
      ukeire += unseen;
    }
  }
  return ukeire;
}
