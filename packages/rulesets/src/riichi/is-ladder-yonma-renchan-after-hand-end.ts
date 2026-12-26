import { HandEndKind } from '@paifu/game-protocol';
import type { HandEndSummary, OriginalSeat } from '@paifu/riichi-core';

/** Ladder yonma: renchan when dealer wins (ron/tsumo) or dealer is tenpai on exhaustive draw. */
export function isLadderYonmaRenchanAfterHandEnd(
  handEnd: HandEndSummary,
  dealerOriginalSeat: OriginalSeat,
): boolean {
  switch (handEnd.kind) {
    case HandEndKind.Ryuukyoku:
      return handEnd.tenpaiSeats.includes(dealerOriginalSeat);
    case HandEndKind.Ron:
    case HandEndKind.Tsumo:
      return handEnd.winner === dealerOriginalSeat;
  }
}
