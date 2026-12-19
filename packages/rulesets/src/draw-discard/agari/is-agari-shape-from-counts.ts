import type { TileId } from '@paifu/tiles';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getAgariCanonicalTileId,
} from './agari-canonical-tile-id.js';
import {
  getKokushiPairTileIdForAgariCounts,
  isChiitoitsuAgariCounts,
} from './agari-tile-counts.js';
import { isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset } from './is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';

const SEQUENCE_FOLLOWERS_BY_START_TILE_ID: ReadonlyMap<TileId, readonly [TileId, TileId]> =
  createSequenceFollowersByStartTileId();

function createSequenceFollowersByStartTileId(): ReadonlyMap<TileId, readonly [TileId, TileId]> {
  const followers = new Map<TileId, readonly [TileId, TileId]>();
  const numberedSuitStarts: readonly (readonly TileId[])[] = [
    AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(0, 9),
    AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(9, 18),
    AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(18, 27),
  ];
  for (const suitTileIds of numberedSuitStarts) {
    for (let rankOffset = 0; rankOffset <= 6; rankOffset += 1) {
      followers.set(suitTileIds[rankOffset]!, [
        suitTileIds[rankOffset + 1]!,
        suitTileIds[rankOffset + 2]!,
      ]);
    }
  }
  return followers;
}

function hasConcealedSets(counts: Map<TileId, number>, setsNeeded: number): boolean {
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
    if (hasConcealedSets(counts, setsNeeded - 1)) {
      counts.set(pivotTileId, pivotCount);
      return true;
    }
    counts.set(pivotTileId, pivotCount);
  }

  const sequenceFollowers = SEQUENCE_FOLLOWERS_BY_START_TILE_ID.get(pivotTileId);
  if (sequenceFollowers !== undefined) {
    const [middleTileId, endTileId] = sequenceFollowers;
    const middleCount = counts.get(middleTileId) ?? 0;
    const endCount = counts.get(endTileId) ?? 0;
    if (pivotCount > 0 && middleCount > 0 && endCount > 0) {
      counts.set(pivotTileId, pivotCount - 1);
      counts.set(middleTileId, middleCount - 1);
      counts.set(endTileId, endCount - 1);
      if (hasConcealedSets(counts, setsNeeded - 1)) {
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

function hasStandardAgariFromCounts(counts: Map<TileId, number>, setsNeeded: number): boolean {
  if (setsNeeded < 0) {
    return false;
  }
  for (const pairTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const pairCount = counts.get(pairTileId) ?? 0;
    if (pairCount < 2) {
      continue;
    }
    counts.set(pairTileId, pairCount - 2);
    const matched = hasConcealedSets(counts, setsNeeded);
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
  return hasStandardAgariFromCounts(counts, 4 - meldCount);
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
  return hasStandardAgariFromCounts(counts, 4 - meldCount);
}

export function removeTileFromAgariCounts(counts: Map<TileId, number>, tileId: TileId): boolean {
  const canonicalTileId = getAgariCanonicalTileId(tileId);
  const currentCount = counts.get(canonicalTileId) ?? 0;
  if (currentCount <= 0) {
    return false;
  }
  counts.set(canonicalTileId, currentCount - 1);
  return true;
}
