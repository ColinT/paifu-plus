import type { MatchRuleset } from '@paifu/riichi-core';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isYakuhaiPairTileIdForContext } from './is-yakuhai-pair-tile-id-for-context.js';

/** All-sequence shape (open or closed) for pinfu-class fu (30 fu ron / 20 fu tsumo at ryanmen). */
export function isKuipinfuFuShapeForInterpretation(
  ruleset: MatchRuleset,
  interpretation: StandardAgariInterpretation,
  context: AgariYakuContext,
): boolean {
  const meldGroups = [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups];
  if (meldGroups.length !== 4) {
    return false;
  }
  for (const group of meldGroups) {
    if (group.kind !== AgariMeldGroupKind.Sequence) {
      return false;
    }
  }
  if (isYakuhaiPairTileIdForContext(ruleset, interpretation.pairTileId, context)) {
    return false;
  }
  return true;
}
