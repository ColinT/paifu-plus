import { HandEndKind, KyokuTurnPhase, isPlayerInRiichi } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { KyokuState } from './kyoku-state.js';

/** Ura dora indicators shown on the wire after a riichi winner's hand ends. */
export function getRevealedUraIndicatorTileIdsForEndedKyoku(kyoku: KyokuState): readonly TileId[] {
  if (kyoku.phase !== KyokuTurnPhase.Ended) {
    return [];
  }
  const handEnd = kyoku.handEnd;
  if (handEnd.kind === HandEndKind.Ryuukyoku) {
    return [];
  }
  const winnerOriginalSeats =
    handEnd.kind === HandEndKind.Tsumo
      ? [handEnd.winner]
      : [handEnd.winner, ...(handEnd.additionalRonWinners?.map((extra) => extra.winner) ?? [])];
  const isSomeWinnerInRiichi = winnerOriginalSeats.some((originalSeat) =>
    isPlayerInRiichi(kyoku.players[originalSeat].riichiDeclaration),
  );
  if (!isSomeWinnerInRiichi) {
    return [];
  }
  return [...kyoku.uraIndicatorTileIds];
}
