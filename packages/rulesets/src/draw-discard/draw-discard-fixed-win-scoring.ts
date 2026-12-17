import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
  type HandEndWinScoring,
  type OriginalSeat,
  type PlayerState,
} from '@paifu/riichi-core';
import { isStandardAgari } from './agari/is-standard-agari.js';
import { getAgariTileIndex } from './agari/get-agari-tile-index.js';
import type { TileId } from '@paifu/riichi-core';
import type { ChiitoitsuModeId } from '@paifu/riichi-core';

/** Same payment shape on every win until real scoring lands. */
export const DEMO_FIXED_WIN_SCORING: HandEndWinScoring = {
  han: 2,
  fu: 30,
  scoreText: '3900 all',
  yaku: [{ yaku: Yaku.AllSimples, han: 1 }],
};

const DEMO_TSUMO_POINTS_PER_OPPONENT = 1300;
const DEMO_RON_DEAL_IN_POINTS = 3900;

function isSevenPairsConcealed(player: PlayerState, extraWinningTileId: TileId | null): boolean {
  if (player.melds.length > 0) {
    return false;
  }
  const counts = new Array(34).fill(0);
  function addTile(tileId: TileId): void {
    counts[getAgariTileIndex(tileId)]! += 1;
  }
  for (const tileId of player.concealedTileIds) {
    addTile(tileId);
  }
  if (extraWinningTileId !== null) {
    addTile(extraWinningTileId);
  }
  let pairs = 0;
  for (const count of counts) {
    if (count === 2) {
      pairs += 1;
    } else if (count !== 0) {
      return false;
    }
  }
  return pairs === 7;
}

export function getDemoWinYakuLines(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
    readonly chiitoitsuMode: ChiitoitsuModeId;
  },
): readonly HandEndYakuLine[] {
  const extra =
    options.isTsumo || player.concealedTileIds.includes(options.winningTileId)
      ? null
      : options.winningTileId;
  const lines: HandEndYakuLine[] = [];
  if (
    isSevenPairsConcealed(player, extra) &&
    isStandardAgari(player, extra, options.chiitoitsuMode)
  ) {
    lines.push({ yaku: Yaku.SevenPairs, han: 2 });
  }
  if (options.isTsumo && player.melds.length === 0) {
    lines.push({ yaku: Yaku.ClosedTsumo, han: 1 });
  }
  if (lines.length === 0) {
    lines.push({ yaku: Yaku.AllSimples, han: 1 });
  }
  return lines;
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
