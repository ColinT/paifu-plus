import type { KyokuState, OriginalSeat, PlayerState } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import type { AgariWinParams } from '../agari/agari-win-params.js';

export type { AgariWinParams } from '../agari/agari-win-params.js';

export type AgariYakuContext = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly winnerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly player: PlayerState;
  readonly winningTileId: AgariWinParams['winningTileId'];
  readonly isTsumo: AgariWinParams['isTsumo'];
  readonly chiitoitsuMode: ChiitoitsuModeId;
};

export function createAgariYakuContextFromKyoku(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winParams: AgariWinParams,
): AgariYakuContext {
  const player = kyoku.players[winnerOriginalSeat];
  return {
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    winnerOriginalSeat,
    round: kyoku.round,
    doraIndicatorTileIds: kyoku.doraIndicatorTileIds,
    player,
    winningTileId: winParams.winningTileId,
    isTsumo: winParams.isTsumo,
    chiitoitsuMode: kyoku.chiitoitsuMode,
  };
}

/** @deprecated Tests and legacy callers — prefer {@link createAgariYakuContextFromKyoku}. */
export function createAgariYakuContext(
  player: PlayerState,
  options: AgariWinParams & {
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): AgariYakuContext {
  return {
    dealerOriginalSeat: player.originalSeat,
    winnerOriginalSeat: player.originalSeat,
    round: 0,
    doraIndicatorTileIds: [],
    player,
    winningTileId: options.winningTileId,
    isTsumo: options.isTsumo,
    chiitoitsuMode: options.chiitoitsuMode,
  };
}

export function getAgariWinParamsForContext(context: AgariYakuContext): AgariWinParams {
  return {
    isTsumo: context.isTsumo,
    winningTileId: context.winningTileId,
  };
}
