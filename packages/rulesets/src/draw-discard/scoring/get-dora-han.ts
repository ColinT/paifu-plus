import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getDoraTileIdForIndicator } from './get-dora-tile-id-for-indicator.js';

function countTileInHand(
  handTileIds: readonly TileId[],
  tileId: TileId,
  ruleset: MatchRuleset,
): number {
  const canonical = ruleset.getAgariCanonicalTileId(tileId);
  let count = 0;
  for (const handTileId of handTileIds) {
    if (ruleset.getAgariCanonicalTileId(handTileId) === canonical) {
      count += 1;
    }
  }
  return count;
}

/** Count aka han for held `scoringAkaTileIds` (wired by the ruleset preset, not `MatchTileset`). */
export function getAkaDoraHanForHandTileIds(
  handTileIds: readonly TileId[],
  scoringAkaTileIds: readonly TileId[],
): number {
  if (scoringAkaTileIds.length === 0) {
    return 0;
  }
  const akaDoraTileIdSet = new Set(scoringAkaTileIds);
  let count = 0;
  for (const handTileId of handTileIds) {
    if (akaDoraTileIdSet.has(handTileId)) {
      count += 1;
    }
  }
  return count;
}

export function getDoraHan(
  handTileIds: readonly TileId[],
  doraIndicatorTileIds: readonly TileId[],
  ruleset: MatchRuleset,
): number {
  let han = 0;
  for (const indicatorTileId of doraIndicatorTileIds) {
    const doraTileId = getDoraTileIdForIndicator(indicatorTileId, ruleset);
    han += countTileInHand(handTileIds, doraTileId, ruleset);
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
