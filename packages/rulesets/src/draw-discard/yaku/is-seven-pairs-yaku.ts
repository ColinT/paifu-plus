import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const AGARI_SEVEN_PAIRS_COUNT = 7;

export function isSevenPairsYaku(
  interpretation: AgariInterpretation,
  _ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (!isChiitoitsuAgariEnabledForChiitoitsuMode(context.chiitoitsuMode)) {
    return false;
  }
  if (interpretation.kind !== AgariInterpretationKind.SevenPairs) {
    return false;
  }
  return interpretation.pairTileIds.length === AGARI_SEVEN_PAIRS_COUNT;
}
