import { type HandEndYakuLine } from '@paifu/game-protocol';
import { Yaku } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
  type HandEndWinScoring,
  type OriginalSeat,
  type PlayerState,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';
import { getAgariYakuLines } from './yaku/get-agari-yaku-lines.js';

/** Same payment shape on every win until real scoring lands. */
export const DEMO_FIXED_WIN_SCORING: HandEndWinScoring = {
  han: 2,
  fu: 30,
  scoreText: '3900 all',
  yaku: [{ yaku: Yaku.AllSimples, han: 1 }],
};

const DEMO_TSUMO_POINTS_PER_OPPONENT = 1300;
const DEMO_RON_DEAL_IN_POINTS = 3900;

export function getDemoWinYakuLines(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): readonly HandEndYakuLine[] {
  return getAgariYakuLines(player, options);
}

export function getDemoWinScoring(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): HandEndWinScoring {
  const yaku = getDemoWinYakuLines(player, options);
  return {
    ...DEMO_FIXED_WIN_SCORING,
    yaku,
  };
}

export function getDemoScoreDeltasForTsumo(
  winner: OriginalSeat,
): readonly [number, number, number, number] {
  const deltas: [number, number, number, number] = [0, 0, 0, 0];
  for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const ordinal = originalSeatOrdinal(seat);
    if (seat === winner) {
      deltas[ordinal] = DEMO_TSUMO_POINTS_PER_OPPONENT * 3;
    } else {
      deltas[ordinal] = -DEMO_TSUMO_POINTS_PER_OPPONENT;
    }
  }
  return deltas;
}

export function getDemoScoreDeltasForRon(
  winner: OriginalSeat,
  loser: OriginalSeat,
): readonly [number, number, number, number] {
  const deltas: [number, number, number, number] = [0, 0, 0, 0];
  deltas[originalSeatOrdinal(winner)] = DEMO_RON_DEAL_IN_POINTS;
  deltas[originalSeatOrdinal(loser)] = -DEMO_RON_DEAL_IN_POINTS;
  return deltas;
}
