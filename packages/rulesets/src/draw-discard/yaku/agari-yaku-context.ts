import type { ChiitoitsuModeId, PlayerState, TileId } from '@paifu/riichi-core';

export type AgariYakuContext = {
  readonly player: PlayerState;
  readonly winningTileId: TileId;
  readonly isTsumo: boolean;
  /** Ron: called tile when it is not already listed in concealed tiles. */
  readonly extraWinningTileId: TileId | null;
  readonly chiitoitsuMode: ChiitoitsuModeId;
};

export function createAgariYakuContext(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): AgariYakuContext {
  const extraWinningTileId =
    options.isTsumo || player.concealedTileIds.includes(options.winningTileId)
      ? null
      : options.winningTileId;
  return {
    player,
    winningTileId: options.winningTileId,
    isTsumo: options.isTsumo,
    extraWinningTileId,
    chiitoitsuMode: options.chiitoitsuMode,
  };
}
