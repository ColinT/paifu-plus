import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

const AGARI_SEVEN_PAIRS_COUNT = 7;

export function isChiitoitsuYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (!isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset(ruleset)) {
    return false;
  }
  if (interpretation.kind !== AgariInterpretationKind.SevenPairs) {
    return false;
  }
  return interpretation.pairTileIds.length === AGARI_SEVEN_PAIRS_COUNT;
}
