import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getClosedHandTilesFromTileIds } from '../agari/get-closed-hand-tiles-from-tile-ids.js';
import { getPairs } from '../agari/get-pairs.js';
import type { DrawDiscardAgariScoringPolicy } from '../draw-discard-agari-scoring-policy.js';
import { isKokushiMusouYaku } from './is-kokushi-musou-yaku.js';

export function isKokushiMusouYakuForAgariInterpretation(
  interpretation: AgariInterpretation,
  agariScoring: DrawDiscardAgariScoringPolicy,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTiles = getClosedHandTilesFromTileIds(interpretation.agariHandTileIds);
  if (!isKokushiMusouYaku(handTiles, agariScoring)) {
    return false;
  }
  const pairs = getPairs(handTiles);
  return pairs[0]!.tileId === agariScoring.getAgariCanonicalTileId(interpretation.pairTileId);
}
