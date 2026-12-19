import type { KyokuState, OriginalSeat, PlayerState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

export type AgariYakuContext = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly winnerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly player: PlayerState;
  readonly winningTileId: TileId;
  readonly isTsumo: boolean;
};

export type AgariYakuWinCompletion = Pick<AgariYakuContext, 'isTsumo' | 'winningTileId'>;

export function createAgariYakuContextFromKyoku(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  winCompletion: AgariYakuWinCompletion,
): AgariYakuContext {
  const player = kyoku.players[winnerOriginalSeat];
  return {
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    winnerOriginalSeat,
    round: kyoku.round,
    doraIndicatorTileIds: kyoku.doraIndicatorTileIds,
    player,
    winningTileId: winCompletion.winningTileId,
    isTsumo: winCompletion.isTsumo,
  };
}

/** @deprecated Tests and legacy callers — prefer {@link createAgariYakuContextFromKyoku}. */
export function createAgariYakuContext(
  player: PlayerState,
  winCompletion: AgariYakuWinCompletion,
): AgariYakuContext {
  return {
    dealerOriginalSeat: player.originalSeat,
    winnerOriginalSeat: player.originalSeat,
    round: 0,
    doraIndicatorTileIds: [],
    player,
    winningTileId: winCompletion.winningTileId,
    isTsumo: winCompletion.isTsumo,
  };
}
