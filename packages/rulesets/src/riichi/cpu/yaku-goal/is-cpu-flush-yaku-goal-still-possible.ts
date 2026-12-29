import type { TileId } from '@paifu/tiles';
import { isHonorAgariTile } from '../../agari/agari-tile-sets.js';
import { getNumberedSuitForCanonicalTileId } from '../../agari/get-numbered-suit-for-canonical-tile-id.js';
import type { NumberedSuit } from '../../agari/numbered-suit.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';

function getFlushSuitForHandTileIds(
  handTileIds: readonly TileId[],
  ruleset: MatchRuleset,
): NumberedSuit | null {
  let flushSuit: NumberedSuit | null = null;
  for (const tileId of handTileIds) {
    if (isHonorAgariTile(tileId, ruleset)) {
      continue;
    }
    const canonicalTileId = ruleset.getAgariCanonicalTileId(tileId);
    const suit = getNumberedSuitForCanonicalTileId(canonicalTileId);
    if (suit === null) {
      return null;
    }
    if (flushSuit === null) {
      flushSuit = suit;
    } else if (flushSuit !== suit) {
      return null;
    }
  }
  return flushSuit;
}

function getAllHandTileIds(context: CpuOpenHandYakuContext): readonly TileId[] {
  const tileIds: TileId[] = [...context.concealedTileIds];
  for (const meld of context.melds) {
    for (const meldTile of meld.tiles) {
      tileIds.push(meldTile.tileId);
    }
  }
  return tileIds;
}

export function isCpuHonitsuYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  const handTileIds = getAllHandTileIds(context);
  const flushSuit = getFlushSuitForHandTileIds(handTileIds, ruleset);
  if (flushSuit === null) {
    return false;
  }
  let isHonorPresent = false;
  for (const tileId of handTileIds) {
    if (isHonorAgariTile(tileId, ruleset)) {
      isHonorPresent = true;
      break;
    }
  }
  return isHonorPresent;
}

export function isCpuChinitsuYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  const handTileIds = getAllHandTileIds(context);
  const flushSuit = getFlushSuitForHandTileIds(handTileIds, ruleset);
  if (flushSuit === null) {
    return false;
  }
  for (const tileId of handTileIds) {
    if (isHonorAgariTile(tileId, ruleset)) {
      return false;
    }
  }
  return true;
}
