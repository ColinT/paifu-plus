import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isMenzenAgariInterpretation } from '../agari/is-menzen-agari-interpretation.js';

/** Hand shape for 門前清自摸和 — {@link getYakuLinesForInterpretation} also requires a tsumo win. */
export function isClosedTsumoAgariShape(interpretation: AgariInterpretation): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  return isMenzenAgariInterpretation(interpretation);
}
