import type { OriginalSeat, PlayerOpenMeld, TileId } from '@paifu/riichi-core';

export type CpuOpenHandYakuContext = {
  readonly originalSeat: OriginalSeat;
  readonly concealedTileIds: readonly TileId[];
  readonly melds: readonly PlayerOpenMeld[];
  readonly isMenzen: boolean;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
};

export function createCpuOpenHandYakuContext(options: {
  readonly originalSeat: OriginalSeat;
  readonly concealedTileIds: readonly TileId[];
  readonly melds: readonly PlayerOpenMeld[];
  readonly dealerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly doraIndicatorTileIds: readonly TileId[];
}): CpuOpenHandYakuContext {
  return {
    originalSeat: options.originalSeat,
    concealedTileIds: options.concealedTileIds,
    melds: options.melds,
    isMenzen: options.melds.length === 0,
    dealerOriginalSeat: options.dealerOriginalSeat,
    round: options.round,
    doraIndicatorTileIds: options.doraIndicatorTileIds,
  };
}
