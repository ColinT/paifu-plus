import type { MatchRuleset } from '@paifu/riichi-core';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import { isMenzenAgariInterpretation } from './is-menzen-agari-interpretation.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isYakuhaiPairTileIdForContext } from './is-yakuhai-pair-tile-id-for-context.js';

/** Menzen four-sequence shape; ryanmen wait is checked in {@link isPinfuYaku}. */
export function isStandardPinfuShapeForInterpretation(
  ruleset: MatchRuleset,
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
  if (isYakuhaiPairTileIdForContext(ruleset, interpretation.pairTileId, context)) {
    return false;
  }
  return true;
}
