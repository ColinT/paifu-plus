import type { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';
import { isHonorAgariTile } from '../agari/agari-tile-sets.js';
import { getNumberedSuitForCanonicalTileId } from '../agari/get-numbered-suit-for-canonical-tile-id.js';
import type { NumberedSuit } from '../agari/numbered-suit.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function isChinitsuHandTileIds(handTileIds: readonly TileId[]): boolean {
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

export function isChinitsuYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  return isChinitsuHandTileIds(interpretation.agariHandTileIds);
}
