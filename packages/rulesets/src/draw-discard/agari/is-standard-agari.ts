import { ChiitoitsuMode } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import type { PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import { getAgariTileIndex } from './get-agari-tile-index.js';

const AGARI_TYPE_COUNT = 34;

const KOKUSHI_INDICES = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33] as const;

function canStartSequence(index: number): boolean {
  return index < 27 && index % 9 < 7;
}

function buildAgariCounts(
  concealedTileIds: readonly TileId[],
  extraWinningTileId: TileId | null,
): number[] {
  const counts = new Array<number>(AGARI_TYPE_COUNT).fill(0);
  function addTile(tileId: TileId): void {
    counts[getAgariTileIndex(tileId)]! += 1;
  }
  for (const tileId of concealedTileIds) {
    addTile(tileId);
  }
  if (extraWinningTileId !== null) {
    addTile(extraWinningTileId);
  }
  return counts;
}

function isChiitoitsu(counts: number[]): boolean {
  let pairs = 0;
  for (const count of counts) {
    if (count === 2) {
      pairs += 1;
    } else if (count !== 0) {
      return false;
    }
  }
  return pairs === 7;
}

function getKokushiInfo(counts: number[]): { isOk: boolean } {
  let total = 0;
  let hasPair = false;
  for (let index = 0; index < AGARI_TYPE_COUNT; index += 1) {
    const count = counts[index]!;
    if (!KOKUSHI_INDICES.includes(index as (typeof KOKUSHI_INDICES)[number])) {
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

function extractSets(counts: number[], setsNeeded: number): boolean {
  if (setsNeeded === 0) {
    return counts.every((count) => count === 0);
  }
  let index = 0;
  while (index < AGARI_TYPE_COUNT && counts[index] === 0) {
    index += 1;
  }
  if (index >= AGARI_TYPE_COUNT) {
    return false;
  }

  if (counts[index]! >= 3) {
    counts[index]! -= 3;
    if (extractSets(counts, setsNeeded - 1)) {
      counts[index]! += 3;
      return true;
    }
    counts[index]! += 3;
  }

  if (canStartSequence(index) && counts[index + 1]! > 0 && counts[index + 2]! > 0) {
    counts[index]! -= 1;
    counts[index + 1]! -= 1;
    counts[index + 2]! -= 1;
    if (extractSets(counts, setsNeeded - 1)) {
      counts[index]! += 1;
      counts[index + 1]! += 1;
      counts[index + 2]! += 1;
      return true;
    }
    counts[index]! += 1;
    counts[index + 1]! += 1;
    counts[index + 2]! += 1;
  }

  return false;
}

function decomposeStandard(counts: number[], setsNeeded: number): boolean {
  const working = counts.slice();
  for (let pairIndex = 0; pairIndex < AGARI_TYPE_COUNT; pairIndex += 1) {
    if (working[pairIndex]! < 2) {
      continue;
    }
    working[pairIndex]! -= 2;
    const scratch = working.slice();
    if (extractSets(scratch, setsNeeded)) {
      return true;
    }
    working[pairIndex]! += 2;
  }
  return false;
}

function isCompleteWithMeldCount(
  counts: number[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  if (meldCount === 0 && chiitoitsuMode === ChiitoitsuMode.Standard && isChiitoitsu(counts)) {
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
  const counts = buildAgariCounts(player.concealedTileIds, extraWinningTileId);
  const tileTotal = counts.reduce((sum, count) => sum + count, 0);
  const expectedTotal = 3 * meldCount + 2 + 3 * (4 - meldCount);
  if (tileTotal !== expectedTotal) {
    return false;
  }
  return isCompleteWithMeldCount(counts, meldCount, chiitoitsuMode);
}
