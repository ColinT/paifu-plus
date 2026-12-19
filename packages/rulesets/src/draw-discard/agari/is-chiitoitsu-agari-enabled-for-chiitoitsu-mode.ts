import { ChiitoitsuMode, type ChiitoitsuModeId } from '@paifu/riichi-core';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';

/** Whether this ruleset’s chiitoitsu variant allows seven-pair shape and yaku (draw/discard demo). */
export function isChiitoitsuSevenPairsAgariEnabledForDrawDiscardRuleset(
  ruleset: DrawDiscardRuleset,
): boolean {
  return isChiitoitsuAgariEnabledForChiitoitsuMode(ruleset.chiitoitsuMode);
}

export function isChiitoitsuAgariEnabledForChiitoitsuMode(
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  return chiitoitsuMode === ChiitoitsuMode.Standard;
}
