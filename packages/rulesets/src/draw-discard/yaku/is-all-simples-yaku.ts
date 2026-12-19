import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import { isSimpleAgariTile } from '../agari/agari-tile-sets.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';

export function isAllSimplesYaku(
  interpretation: AgariInterpretation,
  _agariScoring: DrawDiscardAgariScoringPolicy,
): boolean {
  if (interpretation.kind === AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTileIds = interpretation.agariHandTileIds;
  if (handTileIds.length === 0) {
    return false;
  }
  return handTileIds.every((tileId) => isSimpleAgariTile(tileId));
}
