import type { KyokuState, OriginalSeat, PlayerState, TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import { getAgariHandTilesForPlayer } from '../agari/get-agari-hand-tiles-for-player.js';
import { getAgariHandTileIdsForPlayer } from '../agari/get-agari-hand-tile-ids.js';
import type { HandTile } from '../agari/hand-tile.js';

export type AgariYakuContext = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly winnerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly player: PlayerState;
  readonly winningTileId: TileId;
  readonly isTsumo: boolean;
  /** Ron: called tile when it is not already listed in concealed tiles. */
  readonly extraWinningTileId: TileId | null;
  readonly chiitoitsuMode: ChiitoitsuModeId;
};

export type AgariWinParams = {
  readonly isTsumo: boolean;
  readonly winningTileId: TileId;
};

export function getExtraWinningTileIdForAgari(
  player: PlayerState,
  winParams: AgariWinParams,
): TileId | null {
  return winParams.isTsumo || player.concealedTileIds.includes(winParams.winningTileId)
    ? null
    : winParams.winningTileId;
}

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
    extraWinningTileId: getExtraWinningTileIdForAgari(player, winParams),
    chiitoitsuMode: kyoku.chiitoitsuMode,
  };
}

/** @deprecated Tests and legacy callers — prefer {@link createAgariYakuContextFromKyoku}. */
export function createAgariYakuContext(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): AgariYakuContext {
  const extraWinningTileId = getExtraWinningTileIdForAgari(player, options);
  return {
    dealerOriginalSeat: player.originalSeat,
    winnerOriginalSeat: player.originalSeat,
    round: 0,
    doraIndicatorTileIds: [],
    player,
    winningTileId: options.winningTileId,
    isTsumo: options.isTsumo,
    extraWinningTileId,
    chiitoitsuMode: options.chiitoitsuMode,
  };
}

export function getAgariHandTileIds(context: AgariYakuContext): readonly TileId[] {
  return getAgariHandTileIdsForPlayer(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.player.melds,
  );
}

export function getAgariHandTiles(context: AgariYakuContext): readonly HandTile[] {
  return getAgariHandTilesForPlayer(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.isTsumo,
    context.winningTileId,
    context.player.melds,
  );
}
