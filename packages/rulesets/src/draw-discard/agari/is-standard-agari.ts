import { ChiitoitsuMode } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import type { PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getNumberedSuitSequenceTripleAfter,
  KOKUSHI_AGARI_TILE_IDS,
} from './agari-canonical-tile-id.js';
import {
  buildAgariTileCounts,
  getAgariTileTotal,
  isChiitoitsuAgariCounts,
} from './agari-tile-counts.js';

function getKokushiInfo(counts: Map<TileId, number>): { isOk: boolean } {
  let total = 0;
  let hasPair = false;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    const isKokushiTile = KOKUSHI_AGARI_TILE_IDS.includes(canonicalTileId);
    if (!isKokushiTile) {
      if (count > 0) {
        return { isOk: false };
      }
      continue;
    }
    if (count === 0) {
      return { isOk: false };
    }
    if (count === 2) {
      hasPair = true;
    }
    if (count > 2) {
      return { isOk: false };
    }
    total += count;
  }
  return { isOk: total === 14 && hasPair };
}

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
  if (meldCount === 0 && getKokushiInfo(counts).isOk) {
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
  const expectedTotal = 3 * meldCount + 2 + 3 * (4 - meldCount);
  if (tileTotal !== expectedTotal) {
    return false;
  }
  return isCompleteWithMeldCount(counts, meldCount, chiitoitsuMode);
}
