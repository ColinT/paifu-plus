import type { TileId } from '@paifu/tiles';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';
import { isHonorAgariTile } from '../agari/agari-tile-sets.js';
import { getNumberedSuitForCanonicalTileId } from '../agari/get-numbered-suit-for-canonical-tile-id.js';
import type { NumberedSuit } from '../agari/numbered-suit.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

function isHonitsuHandTileIds(handTileIds: readonly TileId[]): boolean {
  let flushSuit: NumberedSuit | null = null;
  let isHonorPresent = false;
  for (const tileId of handTileIds) {
    const canonicalTileId = getAgariCanonicalTileId(tileId);
    if (isHonorAgariTile(canonicalTileId)) {
      isHonorPresent = true;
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
  return isHonorPresent && flushSuit !== null;
}

export function isHonitsuYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  return isHonitsuHandTileIds(interpretation.agariHandTileIds);
}
