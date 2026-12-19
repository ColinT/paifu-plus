import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import {
  getAgariTileCountsForHandTileIds,
  getKokushiPairTileIdForAgariCounts,
} from '../agari/agari-tile-counts.js';

export function isThirteenOrphansYaku(interpretation: AgariInterpretation): boolean {
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const counts = getAgariTileCountsForHandTileIds(interpretation.agariHandTileIds);
  const pairTileId = getKokushiPairTileIdForAgariCounts(counts);
  if (pairTileId === null) {
    return false;
  }
  return interpretation.pairTileId === pairTileId;
}
