import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import {
  buildAgariTileCounts,
  getKokushiPairTileIdForAgariCounts,
} from '../agari/agari-tile-counts.js';
import type { AgariYakuCheckerParams } from './agari-yaku-definition.js';

export function isThirteenOrphansYaku(params: AgariYakuCheckerParams): boolean {
  const { context, interpretation } = params;
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  if (context.player.melds.length > 0) {
    return false;
  }
  const counts = buildAgariTileCounts(context.player.concealedTileIds, context.extraWinningTileId);
  const pairTileId = getKokushiPairTileIdForAgariCounts(counts);
  if (pairTileId === null) {
    return false;
  }
  return interpretation.pairTileId === pairTileId;
}
