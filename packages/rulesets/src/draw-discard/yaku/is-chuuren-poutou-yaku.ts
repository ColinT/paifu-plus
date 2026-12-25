import type { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isHonorAgariTile } from '../agari/agari-tile-sets.js';
import { getNumberedSuitForCanonicalTileId } from '../agari/get-numbered-suit-for-canonical-tile-id.js';
import { getCanonicalTileIdsForNumberedSuit, type NumberedSuit } from '../agari/numbered-suit.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const CHUUREN_MIN_COUNT_BY_RANK_INDEX = [3, 1, 1, 1, 1, 1, 1, 1, 3] as const;

function getFlushSuitForHandTileIds(
  handTileIds: readonly TileId[],
  ruleset: DrawDiscardRuleset,
): NumberedSuit | null {
  let flushSuit: NumberedSuit | null = null;
  for (const tileId of handTileIds) {
    if (isHonorAgariTile(tileId, ruleset)) {
      return null;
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

/** 九蓮宝燈 shape on the full 14-tile winning hand (any one wait). */
export function isChuurenPoutouForHandTileIds(
  handTileIds: readonly TileId[],
  ruleset: DrawDiscardRuleset,
): boolean {
  if (handTileIds.length === 0) {
    return false;
  }
  const flushSuit = getFlushSuitForHandTileIds(handTileIds, ruleset);
  if (flushSuit === null) {
    return false;
  }
  const suitSequence = getCanonicalTileIdsForNumberedSuit(flushSuit);
  const rankCounts = new Array<number>(9).fill(0);
  for (const tileId of handTileIds) {
    const canonicalTileId = ruleset.getAgariCanonicalTileId(tileId);
    const rankIndex = suitSequence.indexOf(canonicalTileId);
    if (rankIndex < 0) {
      return false;
    }
    rankCounts[rankIndex] += 1;
  }
  for (let rankIndex = 0; rankIndex < 9; rankIndex += 1) {
    if (rankCounts[rankIndex]! < CHUUREN_MIN_COUNT_BY_RANK_INDEX[rankIndex]!) {
      return false;
    }
  }
  return true;
}

export function isChuurenPoutouYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  if (interpretation.openMeldGroups.length > 0) {
    return false;
  }
  return isChuurenPoutouForHandTileIds(interpretation.agariHandTileIds, ruleset);
}
