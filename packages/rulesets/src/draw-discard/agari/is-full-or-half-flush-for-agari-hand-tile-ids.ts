import type { TileId } from '@paifu/tiles';
import { getAgariCanonicalTileId } from './agari-canonical-tile-id.js';
import { isHonorAgariTile } from './agari-tile-sets.js';
import { getNumberedSuitForCanonicalTileId } from './get-numbered-suit-for-canonical-tile-id.js';
import type { NumberedSuit } from './numbered-suit.js';

export function isFullFlushForAgariHandTileIds(handTileIds: readonly TileId[]): boolean {
  let flushSuit: NumberedSuit | null = null;
  for (const tileId of handTileIds) {
    const canonicalTileId = getAgariCanonicalTileId(tileId);
    if (isHonorAgariTile(canonicalTileId)) {
      return false;
    }
    const suit = getNumberedSuitForCanonicalTileId(canonicalTileId);
    if (suit === null) {
      return false;
    }
    if (flushSuit === null) {
      flushSuit = suit;
    } else if (flushSuit !== suit) {
      return false;
    }
  }
  return flushSuit !== null;
}

export function isHalfFlushForAgariHandTileIds(handTileIds: readonly TileId[]): boolean {
  let flushSuit: NumberedSuit | null = null;
  let hasHonor = false;
  for (const tileId of handTileIds) {
    const canonicalTileId = getAgariCanonicalTileId(tileId);
    if (isHonorAgariTile(canonicalTileId)) {
      hasHonor = true;
      continue;
    }
    const suit = getNumberedSuitForCanonicalTileId(canonicalTileId);
    if (suit === null) {
      return false;
    }
    if (flushSuit === null) {
      flushSuit = suit;
    } else if (flushSuit !== suit) {
      return false;
    }
  }
  return hasHonor && flushSuit !== null;
}
