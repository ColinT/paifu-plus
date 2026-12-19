import {
  isIppatsuLiveForOriginalSeat,
  type KyokuState,
  type OriginalSeat,
  type PlayerState,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

export type AgariYakuContext = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly winnerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly player: PlayerState;
  readonly winningTileId: TileId;
  readonly isTsumo: boolean;
  readonly isIppatsuLive: boolean;
};

export type AgariYakuWinCompletion = {
  readonly isTsumo: boolean;
  readonly winningTileId: TileId;
};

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
    isIppatsuLive: isIppatsuLiveForOriginalSeat(kyoku, winnerOriginalSeat),
  };
}

export type AgariYakuContextTestOptions = {
  readonly isIppatsuLive?: boolean;
};

/** @deprecated Tests and legacy callers — prefer {@link createAgariYakuContextFromKyoku}. */
export function createAgariYakuContext(
  player: PlayerState,
  winCompletion: AgariYakuWinCompletion,
  testOptions: AgariYakuContextTestOptions = {},
): AgariYakuContext {
  return {
    dealerOriginalSeat: player.originalSeat,
    winnerOriginalSeat: player.originalSeat,
    round: 0,
    doraIndicatorTileIds: [],
    player,
    winningTileId: winCompletion.winningTileId,
    isTsumo: winCompletion.isTsumo,
    isIppatsuLive: testOptions.isIppatsuLive ?? false,
  };
}
