import type { TileId } from '@paifu/tiles';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  createEmptyAgariTileCounts,
} from './agari-canonical-tile-id.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari-tile-sets.js';

export function getAgariTileCountsForHandTileIds(
  handTileIds: readonly TileId[],
): Map<TileId, number> {
  const counts = createEmptyAgariTileCounts();
  for (const tileId of handTileIds) {
    addTileToAgariCounts(counts, tileId);
  }
  return counts;
}

export function buildAgariTileCounts(
  concealedTileIds: readonly TileId[],
  extraWinningTileId: TileId | null,
): Map<TileId, number> {
  const tileIds: TileId[] = [...concealedTileIds];
  if (extraWinningTileId !== null) {
    tileIds.push(extraWinningTileId);
  }
  return getAgariTileCountsForHandTileIds(tileIds);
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

/** One of each kokushi type plus a second copy of exactly one kokushi type; no other tiles. */
export function getKokushiPairTileIdForAgariCounts(counts: Map<TileId, number>): TileId | null {
  let pairTileId: TileId | null = null;
  for (const kokushiTileId of KOKUSHI_AGARI_TILE_IDS) {
    const count = counts.get(kokushiTileId) ?? 0;
    if (count === 0) {
      return null;
    }
    if (count === 2) {
      if (pairTileId !== null) {
        return null;
      }
      pairTileId = kokushiTileId;
    } else if (count !== 1) {
      return null;
    }
  }
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    if (KOKUSHI_AGARI_TILE_IDS.includes(canonicalTileId)) {
      continue;
    }
    if ((counts.get(canonicalTileId) ?? 0) !== 0) {
      return null;
    }
  }
  if (pairTileId === null) {
    return null;
  }
  return pairTileId;
}
