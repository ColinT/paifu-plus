import { KyokuTurnPhase, LatestDiscardOrCallLocationKind } from '@paifu/game-protocol';
import {
  ClaimWindowKind,
  getLiveWallTileCount,
  isIppatsuLiveForOriginalSeat,
  type KyokuState,
  type OriginalSeat,
  type PlayerState,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { AgariWinSituation } from './agari-win-situation.js';

export type AgariYakuContext = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly winnerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly player: PlayerState;
  readonly winningTileId: TileId;
  readonly isTsumo: boolean;
  readonly isIppatsuLive: boolean;
  readonly winSituation: AgariWinSituation;
};

export type AgariYakuWinCompletion = {
  readonly isTsumo: boolean;
  readonly winningTileId: TileId;
};

export function getAgariWinSituationFromKyoku(
  kyoku: KyokuState,
  isTsumo: boolean,
): AgariWinSituation {
  if (
    !isTsumo &&
    kyoku.phase === KyokuTurnPhase.ClaimWindow &&
    kyoku.claimWindowKind === ClaimWindowKind.Kakan
  ) {
    return AgariWinSituation.Chankan;
  }
  const liveWallTileCount = getLiveWallTileCount(kyoku.wall, kyoku.deadWallTileIds.length);
  if (isTsumo) {
    if (
      kyoku.phase === KyokuTurnPhase.Discard &&
      kyoku.latestDiscardOrCall !== null &&
      kyoku.latestDiscardOrCall.kind === LatestDiscardOrCallLocationKind.Meld &&
      kyoku.latestDiscardOrCall.isKan
    ) {
      return AgariWinSituation.Rinshan;
    }
    if (liveWallTileCount === 0) {
      return AgariWinSituation.Haitei;
    }
    return AgariWinSituation.Standard;
  }
  if (liveWallTileCount === 0) {
    return AgariWinSituation.Houtei;
  }
  return AgariWinSituation.Standard;
}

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
    winSituation: getAgariWinSituationFromKyoku(kyoku, winCompletion.isTsumo),
  };
}

export type AgariYakuContextTestOptions = {
  readonly isIppatsuLive?: boolean;
  readonly winSituation?: AgariWinSituation;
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
    winSituation: testOptions.winSituation ?? AgariWinSituation.Standard,
  };
}
