import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';

const AGARI_SEVEN_PAIRS_COUNT = 7;

export function isSevenPairsYaku(interpretation: AgariInterpretation): boolean {
  if (interpretation.kind !== AgariInterpretationKind.SevenPairs) {
    return false;
  }
  return interpretation.pairTileIds.length === AGARI_SEVEN_PAIRS_COUNT;
}
