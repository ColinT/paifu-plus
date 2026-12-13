import { HandEndKind, type HandEnd, type HandEndYakuLine } from '@paifu/game-protocol';
import type { OriginalSeat } from './seats/original-seat.js';
import type { TileId } from '@paifu/tiles';

export type { HandEndYakuLine } from '@paifu/game-protocol';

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

export type HandEndSummary =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: OriginalSeat;
      readonly winningTileId: TileId;
      readonly scoreDeltas: readonly [number, number, number, number];
    } & HandEndWinScoring)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: OriginalSeat;
      readonly loser: OriginalSeat;
      readonly winningTileId: TileId;
      readonly scoreDeltas: readonly [number, number, number, number];
      readonly additionalRonWinners?: readonly HandEndRonWinnerSummary[];
    } & HandEndWinScoring)
  | {
      readonly kind: HandEndKind.Ryuukyoku;
      readonly scoreDeltas: readonly [number, number, number, number];
      readonly tenpaiSeats: readonly OriginalSeat[];
    };

export function toHandEnd(handEnd: HandEndSummary): HandEnd {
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
        additionalRonWinners: handEnd.additionalRonWinners?.map((extra) => ({
          winner: extra.winner,
          losingSeat: extra.loser,
          winningTileId: extra.winningTileId,
          han: extra.han,
          fu: extra.fu,
          scoreText: extra.scoreText,
          yaku: extra.yaku,
        })),
      };
    case HandEndKind.Ryuukyoku:
      return { kind: HandEndKind.Ryuukyoku, tenpaiSeats: [...handEnd.tenpaiSeats] };
  }
}
