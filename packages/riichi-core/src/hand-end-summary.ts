import { HandEndKind, type HandEndPublicWire } from '@paifu/game-protocol';
import type { SeatIndex } from './seat.js';
import type { TileCode } from './tiles.js';

export type HandEndYakuLine = {
  readonly name: string;
  readonly han: number;
};

export type HandEndWinScoring = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLine[];
};

export type HandEndSummary =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: SeatIndex;
      readonly winningTile: TileCode;
      readonly scoreDeltas: readonly [number, number, number, number];
    } & HandEndWinScoring)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: SeatIndex;
      readonly loser: SeatIndex;
      readonly winningTile: TileCode;
      readonly scoreDeltas: readonly [number, number, number, number];
    } & HandEndWinScoring)
  | {
      readonly kind: HandEndKind.Ryuukyoku;
      readonly scoreDeltas: readonly [number, number, number, number];
      readonly tenpaiSeats: readonly SeatIndex[];
    };

export function handEndSummaryToPublic(handEnd: HandEndSummary): HandEndPublicWire {
  switch (handEnd.kind) {
    case HandEndKind.Tsumo:
      return {
        kind: HandEndKind.Tsumo,
        winner: handEnd.winner,
        winningTile: handEnd.winningTile,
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
        winningTile: handEnd.winningTile,
        han: handEnd.han,
        fu: handEnd.fu,
        scoreText: handEnd.scoreText,
        yaku: handEnd.yaku,
      };
    case HandEndKind.Ryuukyoku:
      return { kind: HandEndKind.Ryuukyoku, tenpaiSeats: [...handEnd.tenpaiSeats] };
  }
}
