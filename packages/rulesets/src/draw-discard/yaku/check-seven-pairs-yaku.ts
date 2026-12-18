import { Yaku, type HandEndYakuLine } from '@paifu/game-protocol';
import { buildAgariTileCounts, isChiitoitsuAgariCounts } from '../agari/agari-tile-counts.js';
import { isStandardAgari } from '../agari/is-standard-agari.js';
import type { AgariYakuChecker } from './agari-yaku-checker.js';

export const checkSevenPairsYaku: AgariYakuChecker = (context) => {
  if (context.player.melds.length > 0) {
    return null;
  }
  const counts = buildAgariTileCounts(context.player.concealedTileIds, context.extraWinningTileId);
  if (
    !isChiitoitsuAgariCounts(counts) ||
    !isStandardAgari(context.player, context.extraWinningTileId, context.chiitoitsuMode)
  ) {
    return null;
  }
  return { yaku: Yaku.SevenPairs, han: 2 };
};
