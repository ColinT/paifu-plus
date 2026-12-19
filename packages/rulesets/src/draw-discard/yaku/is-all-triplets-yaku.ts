import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isAllTripletsYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  for (const group of [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups]) {
    if (group.kind !== AgariMeldGroupKind.Triplet) {
      return false;
    }
  }
  return interpretation.openMeldGroups.length + interpretation.concealedMeldGroups.length === 4;
}
