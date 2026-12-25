import { ChiitoitsuMode, type ChiitoitsuModeId } from '@paifu/riichi-core';
import type { MatchRuleset } from '@paifu/riichi-core';

/** Whether this ruleset’s chiitoitsu variant allows seven-pair shape and yaku (draw/discard demo). */
export function isChiitoitsuSevenPairsAgariEnabledForMatchRuleset(ruleset: MatchRuleset): boolean {
  return isChiitoitsuAgariEnabledForChiitoitsuMode(ruleset.chiitoitsuMode);
}

export function isChiitoitsuAgariEnabledForChiitoitsuMode(
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  return chiitoitsuMode === ChiitoitsuMode.Standard;
}
