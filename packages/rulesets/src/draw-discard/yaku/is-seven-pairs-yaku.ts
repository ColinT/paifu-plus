import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';

const AGARI_SEVEN_PAIRS_COUNT = 7;

export function isSevenPairsYaku(
  interpretation: AgariInterpretation,
  _agariScoring: DrawDiscardAgariScoringPolicy,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.SevenPairs) {
    return false;
  }
  return interpretation.pairTileIds.length === AGARI_SEVEN_PAIRS_COUNT;
}
