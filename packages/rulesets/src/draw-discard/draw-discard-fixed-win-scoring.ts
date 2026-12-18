import { type HandEndYakuLine } from '@paifu/game-protocol';
import type { PlayerState, TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import { getAgariYakuLines } from './yaku/get-agari-yaku-lines.js';

/** @deprecated Demo constants removed — use {@link selectBestWinningAgariOutcome}. */
export function getDemoWinYakuLines(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): readonly HandEndYakuLine[] {
  return getAgariYakuLines(player, options);
}
