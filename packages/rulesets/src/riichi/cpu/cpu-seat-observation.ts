import { isPlayerInRiichi } from '@paifu/game-protocol';
import {
  getLiveWallTileCount,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type KyokuState,
  type OriginalSeat,
  type PlayerOpenMeld,
  type PlayerState,
  type TileId,
} from '@paifu/riichi-core';

type PondDiscard = PlayerState['discards'][number];

export type CpuOpponentObservation = {
  readonly originalSeat: OriginalSeat;
  readonly discards: readonly PondDiscard[];
  readonly melds: readonly PlayerOpenMeld[];
  readonly isInRiichi: boolean;
  readonly score: number;
};

export type CpuSeatObservation = {
  readonly selfOriginalSeat: OriginalSeat;
  readonly selfConcealedTileIds: readonly TileId[];
  readonly selfMelds: readonly PlayerOpenMeld[];
  readonly selfScore: number;
  readonly isSelfInRiichi: boolean;
  readonly opponents: readonly CpuOpponentObservation[];
  readonly tileCatalog: readonly TileId[];
  readonly liveWallTileCount: number;
  readonly dealerOriginalSeat: OriginalSeat;
  readonly doraIndicatorTileIds: readonly TileId[];
  readonly riichiSticks: number;
};

export function createCpuSeatObservation(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  tileCatalog: readonly TileId[] | undefined,
): CpuSeatObservation {
  const resolvedCatalog =
    tileCatalog !== undefined && tileCatalog.length > 0
      ? tileCatalog
      : kyoku.tileCatalog.definitionTileIds;
  const selfPlayer = kyoku.players[originalSeat];
  const opponents: CpuOpponentObservation[] = [];
  for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
    if (seat === originalSeat) {
      continue;
    }
    const player = kyoku.players[seat];
    opponents.push({
      originalSeat: seat,
      discards: player.discards,
      melds: player.melds,
      isInRiichi: isPlayerInRiichi(player.riichiDeclaration),
      score: player.score,
    });
  }
  return {
    selfOriginalSeat: originalSeat,
    selfConcealedTileIds: selfPlayer.concealedTileIds,
    selfMelds: selfPlayer.melds,
    selfScore: selfPlayer.score,
    isSelfInRiichi: isPlayerInRiichi(selfPlayer.riichiDeclaration),
    opponents,
    tileCatalog: resolvedCatalog,
    liveWallTileCount: getLiveWallTileCount(kyoku.wall, kyoku.deadWallTileIds.length),
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    doraIndicatorTileIds: kyoku.doraIndicatorTileIds,
    riichiSticks: kyoku.riichiSticks,
  };
}
