import { HandEndKind, type HandEnd, type HandEndYakuLine } from '@paifu/game-protocol';
import type { SeatIndex } from './seat.js';
import type { TileId } from './tile-definition.js';
import type { TileCatalog } from './tile-catalog.js';
import { tileToWire } from './wire-tile.js';

export type { HandEndYakuLine } from '@paifu/game-protocol';

export type HandEndWinScoring = {
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLine[];
};

export type HandEndRonWinnerSummary = {
  readonly winner: SeatIndex;
  readonly loser: SeatIndex;
  readonly winningTile: TileId;
} & HandEndWinScoring;

export type HandEndSummary =
  | ({
      readonly kind: HandEndKind.Tsumo;
      readonly winner: SeatIndex;
      readonly winningTile: TileId;
      readonly scoreDeltas: readonly [number, number, number, number];
    } & HandEndWinScoring)
  | ({
      readonly kind: HandEndKind.Ron;
      readonly winner: SeatIndex;
      readonly loser: SeatIndex;
      readonly winningTile: TileId;
      readonly scoreDeltas: readonly [number, number, number, number];
      readonly additionalRonWinners?: readonly HandEndRonWinnerSummary[];
    } & HandEndWinScoring)
  | {
      readonly kind: HandEndKind.Ryuukyoku;
      readonly scoreDeltas: readonly [number, number, number, number];
      readonly tenpaiSeats: readonly SeatIndex[];
    };

export function toHandEnd(catalog: TileCatalog, handEnd: HandEndSummary): HandEnd {
  switch (handEnd.kind) {
    case HandEndKind.Tsumo:
      return {
        kind: HandEndKind.Tsumo,
        winner: handEnd.winner,
        winningTile: tileToWire(catalog, handEnd.winningTile),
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
        winningTile: tileToWire(catalog, handEnd.winningTile),
        han: handEnd.han,
        fu: handEnd.fu,
        scoreText: handEnd.scoreText,
        yaku: handEnd.yaku,
        additionalRonWinners: handEnd.additionalRonWinners?.map((extra) => ({
          winner: extra.winner,
          losingSeat: extra.loser,
          winningTile: tileToWire(catalog, extra.winningTile),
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
