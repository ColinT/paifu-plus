import type { TileId } from '@paifu/riichi-core';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
} from './agari/agari-canonical-tile-id.js';
import { isAgariShapeFromCountsForChiitoitsuMode } from './agari/is-agari-shape-from-counts.js';

/** Canonical catalog tiles that complete agari on the given concealed counts and open meld count. */
export function getTenpaiWaitCanonicalTileIds(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
): readonly TileId[] {
  const waitCanonicalTileIds: TileId[] = [];
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const currentCount = counts.get(canonicalTileId) ?? 0;
    if (currentCount >= 4) {
      continue;
    }
    addTileToAgariCounts(counts, canonicalTileId);
    if (isAgariShapeFromCountsForChiitoitsuMode(counts, meldCount, isChiitoitsuEnabled)) {
      waitCanonicalTileIds.push(canonicalTileId);
    }
    counts.set(canonicalTileId, currentCount);
  }
  return waitCanonicalTileIds;
}
