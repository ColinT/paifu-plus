import type { TileId } from '@paifu/tiles';
import { getAgariCanonicalTileId } from './agari-canonical-tile-id.js';
import { isHonorAgariTile } from './agari-tile-sets.js';
import { getCanonicalTileIdsForNumberedSuit, type NumberedSuit } from './numbered-suit.js';
import { getNumberedSuitForCanonicalTileId } from './get-numbered-suit-for-canonical-tile-id.js';

const CHUUREN_MIN_COUNT_BY_RANK_INDEX = [3, 1, 1, 1, 1, 1, 1, 1, 3] as const;

function getFlushSuitForAgariHandTileIds(handTileIds: readonly TileId[]): NumberedSuit | null {
  let flushSuit: NumberedSuit | null = null;
  for (const tileId of handTileIds) {
    const canonicalTileId = getAgariCanonicalTileId(tileId);
    if (isHonorAgariTile(canonicalTileId)) {
      return null;
    }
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
export function isChuurenPoutouForAgariHandTileIds(handTileIds: readonly TileId[]): boolean {
  if (handTileIds.length === 0) {
    return false;
  }
  const flushSuit = getFlushSuitForAgariHandTileIds(handTileIds);
  if (flushSuit === null) {
    return false;
  }
  const suitSequence = getCanonicalTileIdsForNumberedSuit(flushSuit);
  const rankCounts = new Array<number>(9).fill(0);
  for (const tileId of handTileIds) {
    const canonicalTileId = getAgariCanonicalTileId(tileId);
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
