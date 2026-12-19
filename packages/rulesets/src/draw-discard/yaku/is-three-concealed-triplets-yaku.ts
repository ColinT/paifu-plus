import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const CONCEALED_TRIPLETS_REQUIRED_FOR_SANANKOU = 3;

export function isThreeConcealedTripletsYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  let concealedTriplets = 0;
  for (const group of interpretation.concealedMeldGroups) {
    if (group.kind === AgariMeldGroupKind.Triplet) {
      concealedTriplets += 1;
    }
  }
  return concealedTriplets === CONCEALED_TRIPLETS_REQUIRED_FOR_SANANKOU;
}
