import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';
import { getDoraTileIdForIndicator } from './get-dora-tile-id-for-indicator.js';

function countTileInHand(handTileIds: readonly TileId[], tileId: TileId): number {
  const canonical = getAgariCanonicalTileId(tileId);
  let count = 0;
  for (const handTileId of handTileIds) {
    if (getAgariCanonicalTileId(handTileId) === canonical) {
      count += 1;
    }
  }
  return count;
}

/** Each ruleset-red tile id in the winning 14 counts one aka (red) dora han. */
export function getAkaDoraHan(
  handTileIds: readonly TileId[],
  redTileIds: readonly TileId[],
): number {
  if (redTileIds.length === 0) {
    return 0;
  }
  const redTileIdSet = new Set(redTileIds);
  let count = 0;
  for (const handTileId of handTileIds) {
    if (redTileIdSet.has(handTileId)) {
      count += 1;
    }
  }
  return count;
}

export function getDoraHan(
  handTileIds: readonly TileId[],
  doraIndicatorTileIds: readonly TileId[],
): number {
  let han = 0;
  for (const indicatorTileId of doraIndicatorTileIds) {
    const doraTileId = getDoraTileIdForIndicator(indicatorTileId);
    han += countTileInHand(handTileIds, doraTileId);
  }
  return han;
}

export function getYakuLinesWithDoraHan(
  yakuLines: readonly HandEndYakuLine[],
  doraHan: number,
): HandEndYakuLine[] {
  if (doraHan <= 0) {
    return [...yakuLines];
  }
  const lines = [...yakuLines];
  lines.push({ yaku: Yaku.Dora, han: doraHan });
  return lines;
}
