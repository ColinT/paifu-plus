import { ChiitoitsuMode, type ChiitoitsuModeId } from '@paifu/riichi-core';

/** Whether seven-pair shape and yaku apply for this kyoku chiitoitsu variant (draw/discard demo). */
export function isChiitoitsuAgariEnabledForChiitoitsuMode(
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  return chiitoitsuMode === ChiitoitsuMode.Standard;
}
