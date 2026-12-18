import type { ChiitoitsuModeId, PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getAgariInterpretations } from './get-agari-interpretations.js';

/**
 * @param extraWinningTileId When the win is on a discard, the called tile is not in concealed.
 */
export function isStandardAgari(
  player: PlayerState,
  extraWinningTileId: TileId | null,
  chiitoitsuMode: ChiitoitsuModeId,
): boolean {
  return getAgariInterpretations(player, extraWinningTileId, chiitoitsuMode).length > 0;
}
