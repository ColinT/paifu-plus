import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isMenzenAgariInterpretation } from '../agari/is-menzen-agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

/** 門前清自摸和 */
export function isClosedTsumoAgariShape(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  if (!context.isTsumo) {
    return false;
  }
  return isMenzenAgariInterpretation(interpretation);
}
