import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import {
  addTileToAgariCounts,
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  createEmptyAgariTileCounts,
} from './agari-canonical-tile-id.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { KOKUSHI_AGARI_TILE_IDS } from './agari-tile-sets.js';

export function getAgariTileCountsForHandTileIds(
  handTileIds: readonly TileId[],
  ruleset: MatchRuleset,
): Map<TileId, number> {
  const counts = createEmptyAgariTileCounts();
  for (const tileId of handTileIds) {
    addTileToAgariCounts(counts, tileId, ruleset.getAgariCanonicalTileId);
  }
  return counts;
}

export function buildAgariTileCountsForContext(
  context: AgariYakuContext,
  ruleset: MatchRuleset,
): Map<TileId, number> {
  const tileIds: TileId[] = [...context.player.concealedTileIds];
  if (!context.isTsumo) {
    tileIds.push(context.winningTileId);
  }
  return getAgariTileCountsForHandTileIds(tileIds, ruleset);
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

/**
 * One of each kokushi type plus a second copy of exactly one kokushi type; no other tiles.
 * {@link kokushiAgariTileIds} are canonical agari tile ids (same shape as {@link KOKUSHI_AGARI_TILE_IDS}).
 */
export function getKokushiPairTileIdForAgariCounts(
  counts: Map<TileId, number>,
  kokushiAgariTileIds: readonly TileId[] = KOKUSHI_AGARI_TILE_IDS,
): TileId | null {
  const kokushiAgariTileIdSet = new Set(kokushiAgariTileIds);
  let pairTileId: TileId | null = null;
  for (const kokushiTileId of kokushiAgariTileIds) {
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
    if (kokushiAgariTileIdSet.has(canonicalTileId)) {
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
