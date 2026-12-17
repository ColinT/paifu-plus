import { ChiitoitsuMode } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import type { PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getNumberedSuitSequenceTripleAfter,
} from './agari-canonical-tile-id.js';
import {
  buildAgariTileCounts,
  getAgariTileTotal,
  isChiitoitsuAgariCounts,
} from './agari-tile-counts.js';

function extractSets(counts: Map<TileId, number>, setsNeeded: number): boolean {
  if (setsNeeded === 0) {
    return AGARI_CANONICAL_TILE_IDS_IN_ORDER.every(
      (canonicalTileId) => (counts.get(canonicalTileId) ?? 0) === 0,
    );
  }
  let pivotTileId: TileId | null = null;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    if ((counts.get(canonicalTileId) ?? 0) > 0) {
      pivotTileId = canonicalTileId;
      break;
    }
  }
  if (pivotTileId === null) {
    return false;
  }

  const pivotCount = counts.get(pivotTileId) ?? 0;
  if (pivotCount >= 3) {
    counts.set(pivotTileId, pivotCount - 3);
    if (extractSets(counts, setsNeeded - 1)) {
      counts.set(pivotTileId, pivotCount);
      return true;
    }
    counts.set(pivotTileId, pivotCount);
  }

  const sequenceTriple = getNumberedSuitSequenceTripleAfter(pivotTileId);
  if (sequenceTriple !== null) {
    const [, middleTileId, endTileId] = sequenceTriple;
    const middleCount = counts.get(middleTileId) ?? 0;
    const endCount = counts.get(endTileId) ?? 0;
    if (pivotCount > 0 && middleCount > 0 && endCount > 0) {
      counts.set(pivotTileId, pivotCount - 1);
      counts.set(middleTileId, middleCount - 1);
      counts.set(endTileId, endCount - 1);
      if (extractSets(counts, setsNeeded - 1)) {
        counts.set(pivotTileId, pivotCount);
        counts.set(middleTileId, middleCount);
        counts.set(endTileId, endCount);
        return true;
      }
      counts.set(pivotTileId, pivotCount);
      counts.set(middleTileId, middleCount);
      counts.set(endTileId, endCount);
    }
  }

  return false;
}

function decomposeStandard(counts: Map<TileId, number>, setsNeeded: number): boolean {
  const working = new Map(counts);
  for (const pairTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const pairCount = working.get(pairTileId) ?? 0;
    if (pairCount < 2) {
      continue;
    }
    working.set(pairTileId, pairCount - 2);
    const scratch = new Map(working);
    if (extractSets(scratch, setsNeeded)) {
      return true;
    }
    working.set(pairTileId, pairCount);
  }
  return false;
}

function isCompleteWithMeldCount(
  counts: Map<TileId, number>,
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  if (
    meldCount === 0 &&
    chiitoitsuMode === ChiitoitsuMode.Standard &&
    isChiitoitsuAgariCounts(counts)
  ) {
    return true;
  }
  const setsNeeded = 4 - meldCount;
  if (setsNeeded < 0) {
    return false;
  }
  return decomposeStandard(counts, setsNeeded);
}

/**
 * @param extraWinningTileId When the win is on a discard, the called tile is not in concealed.
 */
export function isStandardAgari(
  player: PlayerState,
  extraWinningTileId: TileId | null,
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  const meldCount = player.melds.length;
  const counts = buildAgariTileCounts(player.concealedTileIds, extraWinningTileId);
  const tileTotal = getAgariTileTotal(counts);
  // Multiset counts concealed tiles only — open meld tiles live on `player.melds`, not in counts.
  // A ron discard is always folded in via `extraWinningTileId` (even if that id is already in hand).
  let expectedTotal = player.concealedTileIds.length;
  if (extraWinningTileId !== null) {
    expectedTotal += 1;
  }
  if (tileTotal !== expectedTotal) {
    return false;
  }
  return isCompleteWithMeldCount(counts, meldCount, chiitoitsuMode);
}
