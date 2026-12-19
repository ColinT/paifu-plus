import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import { isMenzenAgariInterpretation } from './is-menzen-agari-interpretation.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isYakuhaiPairTileIdForContext } from './is-yakuhai-pair-tile-id-for-context.js';

/**
 * Menzen four-sequence pinfu shape — wait type not refined ({@link getFuForStandardInterpretation}
 * assumes ryanmen until interpretations carry wait metadata).
 */
export function isStandardPinfuShapeForInterpretation(
  interpretation: StandardAgariInterpretation,
  context: AgariYakuContext,
): boolean {
  if (!isMenzenAgariInterpretation(interpretation)) {
    return false;
  }
  if (interpretation.concealedMeldGroups.length !== 4) {
    return false;
  }
  for (const group of interpretation.concealedMeldGroups) {
    if (group.kind !== AgariMeldGroupKind.Sequence) {
      return false;
    }
  }
  if (isYakuhaiPairTileIdForContext(interpretation.pairTileId, context)) {
    return false;
  }
  return true;
}
