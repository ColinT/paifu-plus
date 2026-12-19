import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';

export function isThirteenOrphansYaku(interpretation: AgariInterpretation): boolean {
  return interpretation.kind === AgariInterpretationKind.ThirteenOrphans;
}
