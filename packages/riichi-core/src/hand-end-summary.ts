import {
  HandEndKind,
  type HandEnd,
  type HandEndPayment,
  type HandEndWinReveal,
  type HandEndYakuLine,
} from '@paifu/game-protocol';
import type { OriginalSeat } from './seats/original-seat.js';
import type { TileId } from '@paifu/tiles';

export type { HandEndYakuLine } from '@paifu/game-protocol';

export type HandEndSettlement = {
  readonly scoreDeltas: readonly [number, number, number, number];
  readonly payments: readonly HandEndPayment[];
};

export type HandEndWinScoring = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLine[];
};

export type HandEndRonWinnerSummary = {
  readonly winner: OriginalSeat;
  readonly loser: OriginalSeat;
  readonly winningTileId: TileId;
} & HandEndWinScoring;

export type HandEndWinWithReveal = {
  /** Omitted on older in-memory summaries until rulesets dist is rebuilt. */
  readonly winReveals?: readonly HandEndWinReveal[];
};

export type HandEndSummary =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: OriginalSeat;
      readonly winningTileId: TileId;
    } & HandEndWinScoring &
      HandEndSettlement &
      HandEndWinWithReveal)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: OriginalSeat;
      readonly loser: OriginalSeat;
      readonly winningTileId: TileId;
      readonly additionalRonWinners?: readonly HandEndRonWinnerSummary[];
    } & HandEndWinScoring &
      HandEndSettlement &
      HandEndWinWithReveal)
  | ({
      readonly kind: HandEndKind.Ryuukyoku;
      readonly tenpaiSeats: readonly OriginalSeat[];
    } & HandEndSettlement);

function toHandEndSettlement(handEnd: HandEndSettlement): HandEndSettlement {
  return {
    scoreDeltas: [...handEnd.scoreDeltas] as [number, number, number, number],
    payments: [...handEnd.payments],
  };
}

function getWinRevealsForTsumoOrRonHandEnd(
  handEnd: HandEndSummary & HandEndWinWithReveal,
): readonly HandEndWinReveal[] {
  return handEnd.winReveals === undefined ? [] : [...handEnd.winReveals];
}

export function toHandEnd(handEnd: HandEndSummary): HandEnd {
  const settlement = toHandEndSettlement(handEnd);
  switch (handEnd.kind) {
    case HandEndKind.Tsumo:
      return {
        kind: HandEndKind.Tsumo,
        winner: handEnd.winner,
        winningTileId: handEnd.winningTileId,
        han: handEnd.han,
        fu: handEnd.fu,
        scoreText: handEnd.scoreText,
        yaku: handEnd.yaku,
        winReveals: getWinRevealsForTsumoOrRonHandEnd(handEnd),
        ...settlement,
      };
    case HandEndKind.Ron:
      return {
        kind: HandEndKind.Ron,
        winner: handEnd.winner,
        loser: handEnd.loser,
        winningTileId: handEnd.winningTileId,
        han: handEnd.han,
        fu: handEnd.fu,
        scoreText: handEnd.scoreText,
        yaku: handEnd.yaku,
        winReveals: getWinRevealsForTsumoOrRonHandEnd(handEnd),
        additionalRonWinners: handEnd.additionalRonWinners?.map((extra) => ({
          winner: extra.winner,
          losingSeat: extra.loser,
          winningTileId: extra.winningTileId,
          han: extra.han,
          fu: extra.fu,
          scoreText: extra.scoreText,
          yaku: extra.yaku,
        })),
        ...settlement,
      };
    case HandEndKind.Ryuukyoku:
      return {
        kind: HandEndKind.Ryuukyoku,
        tenpaiSeats: [...handEnd.tenpaiSeats],
        ...settlement,
      };
  }
}
