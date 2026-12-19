import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getDuplicateConcealedSequencePairCountForStandardInterpretation } from '../agari/get-standard-interpretation-meld-groups.js';
import { isMenzenAgariInterpretation } from '../agari/is-menzen-agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const DUPLICATE_CONCEALED_SEQUENCE_PAIRS_FOR_RYANPEIKOU = 2;

export function isRyanpeikouYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  if (!isMenzenAgariInterpretation(interpretation)) {
    return false;
  }
  return (
    getDuplicateConcealedSequencePairCountForStandardInterpretation(interpretation) ===
    DUPLICATE_CONCEALED_SEQUENCE_PAIRS_FOR_RYANPEIKOU
  );
}
