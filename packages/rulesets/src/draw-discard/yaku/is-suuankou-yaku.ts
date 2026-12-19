import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const CONCEALED_TRIPLETS_REQUIRED_FOR_SUUANKOU = 4;

export function isSuuankouYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  if (interpretation.openMeldGroups.length > 0) {
    return false;
  }
  if (interpretation.concealedMeldGroups.length !== CONCEALED_TRIPLETS_REQUIRED_FOR_SUUANKOU) {
    return false;
  }
  return interpretation.concealedMeldGroups.every(
    (group) => group.kind === AgariMeldGroupKind.Triplet,
  );
}
