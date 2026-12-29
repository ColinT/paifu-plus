import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getNumberedSuitSequenceTripleAfter,
} from '../agari/agari-canonical-tile-id.js';
import { getTenpaiWaitCanonicalTileIds } from '../get-tenpai-wait-canonical-tile-ids.js';
import {
  cloneAgariTileCounts,
  getAgariCountsCacheKey,
  getAgariTileCountSum,
} from './clone-agari-tile-counts.js';

const shantenMemo = new Map<string, number>();

function isThirteenTileTenpaiFromCounts(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
  ruleset: MatchRuleset,
): boolean {
  return getTenpaiWaitCanonicalTileIds(counts, meldCount, isChiitoitsuEnabled, ruleset).length > 0;
}

function getChiitoitsuShantenFromCounts(counts: Map<TileId, number>): number {
  let pairCount = 0;
  let kinds = 0;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    if (count >= 2) {
      pairCount += 1;
    }
    if (count >= 1) {
      kinds += 1;
    }
  }
  return 6 - pairCount + Math.max(0, 7 - kinds);
}

function getStandardShantenFromCounts(counts: Map<TileId, number>, openMeldCount: number): number {
  const setsNeeded = 4 - openMeldCount;
  let minShanten = 8;

  function updateResult(completeSets: number, taatsu: number, isPairDeclared: boolean): void {
    const usedSets = Math.min(setsNeeded, completeSets);
    let taatsuUsed = Math.min(taatsu, setsNeeded - usedSets);
    let shanten = 2 * (setsNeeded - usedSets) - taatsuUsed - (isPairDeclared ? 1 : 0) - 1;
    if (!isPairDeclared && taatsuUsed > 0) {
      shanten = 2 * (setsNeeded - usedSets) - (taatsuUsed - 1) - 1;
    }
    minShanten = Math.min(minShanten, shanten);
  }

  function run(
    working: Map<TileId, number>,
    completeSets: number,
    taatsu: number,
    isPairDeclared: boolean,
  ): void {
    const optimistic =
      2 * Math.max(0, setsNeeded - completeSets) - taatsu - (isPairDeclared ? 1 : 0) - 1;
    if (optimistic >= minShanten) {
      return;
    }

    let pivotTileId: TileId | null = null;
    for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
      if ((working.get(canonicalTileId) ?? 0) > 0) {
        pivotTileId = canonicalTileId;
        break;
      }
    }
    if (pivotTileId === null) {
      updateResult(completeSets, taatsu, isPairDeclared);
      return;
    }

    const pivotCount = working.get(pivotTileId) ?? 0;

    if (completeSets < setsNeeded && pivotCount >= 3) {
      working.set(pivotTileId, pivotCount - 3);
      run(working, completeSets + 1, taatsu, isPairDeclared);
      working.set(pivotTileId, pivotCount);
    }

    const sequenceTriple = getNumberedSuitSequenceTripleAfter(pivotTileId);
    if (sequenceTriple !== null && completeSets < setsNeeded) {
      const [, middleTileId, endTileId] = sequenceTriple;
      const middleCount = working.get(middleTileId) ?? 0;
      const endCount = working.get(endTileId) ?? 0;
      if (pivotCount > 0 && middleCount > 0 && endCount > 0) {
        working.set(pivotTileId, pivotCount - 1);
        working.set(middleTileId, middleCount - 1);
        working.set(endTileId, endCount - 1);
        run(working, completeSets + 1, taatsu, isPairDeclared);
        working.set(pivotTileId, pivotCount);
        working.set(middleTileId, middleCount);
        working.set(endTileId, endCount);
      }
    }

    if (pivotCount >= 2 && taatsu < setsNeeded) {
      working.set(pivotTileId, pivotCount - 2);
      run(working, completeSets, taatsu + 1, isPairDeclared);
      working.set(pivotTileId, pivotCount);
    }

    if (sequenceTriple !== null && taatsu < setsNeeded) {
      const [, middleTileId, endTileId] = sequenceTriple;
      const middleCount = working.get(middleTileId) ?? 0;
      const endCount = working.get(endTileId) ?? 0;
      if (pivotCount > 0 && middleCount > 0) {
        working.set(pivotTileId, pivotCount - 1);
        working.set(middleTileId, middleCount - 1);
        run(working, completeSets, taatsu + 1, isPairDeclared);
        working.set(pivotTileId, pivotCount);
        working.set(middleTileId, middleCount);
      }
      if (pivotCount > 0 && endCount > 0) {
        working.set(pivotTileId, pivotCount - 1);
        working.set(endTileId, endCount - 1);
        run(working, completeSets, taatsu + 1, isPairDeclared);
        working.set(pivotTileId, pivotCount);
        working.set(endTileId, endCount);
      }
    }

    working.set(pivotTileId, pivotCount - 1);
    run(working, completeSets, taatsu, isPairDeclared);
    working.set(pivotTileId, pivotCount);
  }

  const base = cloneAgariTileCounts(counts);
  run(base, 0, 0, false);
  return Math.max(-1, minShanten);
}

function getThirteenTileShanten(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
  ruleset: MatchRuleset,
): number {
  const cacheKey = getAgariCountsCacheKey(counts, meldCount);
  const cached = shantenMemo.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  if (isThirteenTileTenpaiFromCounts(counts, meldCount, isChiitoitsuEnabled, ruleset)) {
    shantenMemo.set(cacheKey, 0);
    return 0;
  }
  const standard = getStandardShantenFromCounts(counts, meldCount);
  let result = standard;
  if (isChiitoitsuEnabled && meldCount === 0) {
    result = Math.min(result, getChiitoitsuShantenFromCounts(counts));
  }
  shantenMemo.set(cacheKey, result);
  return result;
}

const allCountsShantenMemo = new Map<string, number>();

function getShantenFromAgariCountsCore(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
  ruleset: MatchRuleset,
): number {
  const memoKey = `${getAgariCountsCacheKey(counts, meldCount)}:${isChiitoitsuEnabled}`;
  const memoized = allCountsShantenMemo.get(memoKey);
  if (memoized !== undefined) {
    return memoized;
  }

  let computed: number;
  const total = getAgariTileCountSum(counts);
  if (total < 13) {
    if (total <= 10) {
      computed = Math.min(8, 13 - total);
    } else if (total === 12) {
      let minShanten = 8;
      for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
        const working = cloneAgariTileCounts(counts);
        working.set(canonicalTileId, (working.get(canonicalTileId) ?? 0) + 1);
        minShanten = Math.min(
          minShanten,
          getShantenFromAgariCountsCore(working, meldCount, isChiitoitsuEnabled, ruleset),
        );
      }
      computed = minShanten;
    } else if (total === 11) {
      let minShanten = 8;
      for (const firstTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
        const afterFirst = cloneAgariTileCounts(counts);
        afterFirst.set(firstTileId, (afterFirst.get(firstTileId) ?? 0) + 1);
        for (const secondTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
          const afterSecond = cloneAgariTileCounts(afterFirst);
          afterSecond.set(secondTileId, (afterSecond.get(secondTileId) ?? 0) + 1);
          if (getAgariTileCountSum(afterSecond) !== 13) {
            continue;
          }
          minShanten = Math.min(
            minShanten,
            getShantenFromAgariCountsCore(afterSecond, meldCount, isChiitoitsuEnabled, ruleset),
          );
        }
      }
      computed = minShanten;
    } else {
      computed = 8;
    }
    allCountsShantenMemo.set(memoKey, computed);
    return computed;
  }
  if (total === 13) {
    computed = getThirteenTileShanten(counts, meldCount, isChiitoitsuEnabled, ruleset);
    allCountsShantenMemo.set(memoKey, computed);
    return computed;
  }
  if (total === 14) {
    let minShanten = 8;
    for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
      const currentCount = counts.get(canonicalTileId) ?? 0;
      if (currentCount <= 0) {
        continue;
      }
      counts.set(canonicalTileId, currentCount - 1);
      minShanten = Math.min(
        minShanten,
        getShantenFromAgariCountsCore(counts, meldCount, isChiitoitsuEnabled, ruleset),
      );
      counts.set(canonicalTileId, currentCount);
    }
    computed = minShanten;
    allCountsShantenMemo.set(memoKey, computed);
    return computed;
  }
  if (total > 14) {
    const working = cloneAgariTileCounts(counts);
    while (getAgariTileCountSum(working) > 14) {
      let removed = false;
      for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
        const currentCount = working.get(canonicalTileId) ?? 0;
        if (currentCount <= 0) {
          continue;
        }
        working.set(canonicalTileId, currentCount - 1);
        removed = true;
        break;
      }
      if (!removed) {
        break;
      }
    }
    computed = getShantenFromAgariCountsCore(working, meldCount, isChiitoitsuEnabled, ruleset);
    allCountsShantenMemo.set(memoKey, computed);
    return computed;
  }
  computed = 8;
  allCountsShantenMemo.set(memoKey, computed);
  return computed;
}

/** Menzen shape shanten (standard plus chiitoitsu when enabled). */
export function getClosedHandShantenFromAgariCounts(
  counts: Map<TileId, number>,
  isChiitoitsuEnabled: boolean,
  ruleset: MatchRuleset,
): number {
  return getShantenFromAgariCountsCore(counts, 0, isChiitoitsuEnabled, ruleset);
}

/** Open-hand standard shanten only. */
export function getOpenHandShantenFromAgariCounts(
  counts: Map<TileId, number>,
  openMeldCount: number,
  ruleset: MatchRuleset,
): number {
  if (openMeldCount < 1) {
    throw new Error('getOpenHandShantenFromAgariCounts requires openMeldCount >= 1');
  }
  return getShantenFromAgariCountsCore(counts, openMeldCount, false, ruleset);
}

/** Minimum shanten for concealed tile counts plus open meld count. */
export function getShantenFromAgariCounts(
  counts: Map<TileId, number>,
  meldCount: number,
  isChiitoitsuEnabled: boolean,
  ruleset: MatchRuleset,
): number {
  if (meldCount === 0) {
    return getClosedHandShantenFromAgariCounts(counts, isChiitoitsuEnabled, ruleset);
  }
  return getOpenHandShantenFromAgariCounts(counts, meldCount, ruleset);
}
