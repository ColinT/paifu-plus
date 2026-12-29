import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import {
  createCpuOpenHandYakuContext,
  type CpuOpenHandYakuContext,
} from './cpu-open-hand-yaku-context.js';

export function createCpuOpenHandYakuContextFromKyoku(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
): CpuOpenHandYakuContext {
  const player = kyoku.players[originalSeat];
  return createCpuOpenHandYakuContext({
    originalSeat,
    concealedTileIds: player.concealedTileIds,
    melds: player.melds,
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    round: kyoku.round,
    doraIndicatorTileIds: kyoku.doraIndicatorTileIds,
  });
}
