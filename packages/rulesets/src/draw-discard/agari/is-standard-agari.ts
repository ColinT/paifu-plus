import type { ChiitoitsuModeId, PlayerState } from '@paifu/riichi-core';
import type { AgariWinParams } from './agari-win-params.js';
import { getAgariInterpretations } from './get-agari-interpretations.js';

export function isStandardAgari(
  player: PlayerState,
  winParams: AgariWinParams,
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  return getAgariInterpretations(player, winParams, chiitoitsuMode).length > 0;
}
