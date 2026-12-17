import type { TileId } from '@paifu/tiles';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  createEmptyAgariTileCounts,
} from './agari-canonical-tile-id.js';

export function buildAgariTileCounts(
  concealedTileIds: readonly TileId[],
  extraWinningTileId: TileId | null,
): Map<TileId, number> {
  const counts = createEmptyAgariTileCounts();
  for (const tileId of concealedTileIds) {
    addTileToAgariCounts(counts, tileId);
  }
  if (extraWinningTileId !== null) {
    addTileToAgariCounts(counts, extraWinningTileId);
  }
  return counts;
}

export function getAgariTileTotal(counts: Map<TileId, number>): number {
  let total = 0;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    total += counts.get(canonicalTileId) ?? 0;
  }
  return total;
}

export function isChiitoitsuAgariCounts(counts: Map<TileId, number>): boolean {
  let pairs = 0;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    if (count === 2) {
      pairs += 1;
    } else if (count !== 0) {
      return false;
    }
  }
  return pairs === 7;
}
