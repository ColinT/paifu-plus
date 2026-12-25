import type { TileId } from '@paifu/tiles';
import type { MatchRuleset } from '@paifu/riichi-core';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getNumberedSuitSequenceTripleAfter,
} from './agari-canonical-tile-id.js';
import {
  getKokushiPairTileIdForAgariCounts,
  isChiitoitsuAgariCounts,
} from './agari-tile-counts.js';
import { isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset } from './is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';

function isConcealedSetsShape(counts: Map<TileId, number>, setsNeeded: number): boolean {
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
    if (isConcealedSetsShape(counts, setsNeeded - 1)) {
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
      if (isConcealedSetsShape(counts, setsNeeded - 1)) {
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

function isStandardAgariFromCounts(counts: Map<TileId, number>, setsNeeded: number): boolean {
  if (setsNeeded < 0) {
    return false;
  }
  for (const pairTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const pairCount = counts.get(pairTileId) ?? 0;
    if (pairCount < 2) {
      continue;
    }
    counts.set(pairTileId, pairCount - 2);
    const matched = isConcealedSetsShape(counts, setsNeeded);
    counts.set(pairTileId, pairCount);
    if (matched) {
      return true;
    }
  }
  return false;
}

/** Shape-only agari check used for tenpai / riichi legality. */
export function isAgariShapeFromCounts(
  ruleset: DrawDiscardRuleset,
  counts: Map<TileId, number>,
  meldCount: number,
): boolean {
  if (meldCount === 0 && getKokushiPairTileIdForAgariCounts(counts) !== null) {
    return true;
  }
  if (
    meldCount === 0 &&
    isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset(ruleset) &&
    isChiitoitsuAgariCounts(counts)
  ) {
    return true;
  }
  return isStandardAgariFromCounts(counts, 4 - meldCount);
}

export function isAgariShapeFromCountsForChiitoitsuMode(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
): boolean {
  if (meldCount === 0 && getKokushiPairTileIdForAgariCounts(counts) !== null) {
    return true;
  }
  if (meldCount === 0 && isChiitoitsuEnabled && isChiitoitsuAgariCounts(counts)) {
    return true;
  }
  return isStandardAgariFromCounts(counts, 4 - meldCount);
}

export function removeTileFromAgariCounts(
  counts: Map<TileId, number>,
  tileId: TileId,
  ruleset: MatchRuleset,
): boolean {
  const canonicalTileId = ruleset.getAgariCanonicalTileId(tileId);
  const currentCount = counts.get(canonicalTileId) ?? 0;
  if (currentCount <= 0) {
    return false;
  }
  counts.set(canonicalTileId, currentCount - 1);
  return true;
}
