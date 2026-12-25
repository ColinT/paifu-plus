import { AgariInterpretationKind } from './agari-interpretation-kind.js';
import type { AgariInterpretation } from './agari-interpretation.js';

export function isMenzenAgariInterpretation(interpretation: AgariInterpretation): boolean {
  switch (interpretation.kind) {
    case AgariInterpretationKind.ThirteenOrphans:
    case AgariInterpretationKind.SevenPairs:
      return true;
    case AgariInterpretationKind.Standard:
      return interpretation.openMeldGroups.length === 0;
  }
}
