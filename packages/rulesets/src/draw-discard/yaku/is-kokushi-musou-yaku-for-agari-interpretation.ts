import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getClosedHandTilesFromTileIds } from '../agari/get-closed-hand-tiles-from-tile-ids.js';
import { getPairs } from '../agari/get-pairs.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isKokushiMusouYaku } from './is-kokushi-musou-yaku.js';

export function isKokushiMusouYakuForAgariInterpretation(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTiles = getClosedHandTilesFromTileIds(interpretation.agariHandTileIds);
  if (!isKokushiMusouYaku(handTiles, ruleset)) {
    return false;
  }
  const pairs = getPairs(handTiles);
  const expectedPairTileId = ruleset.getAgariCanonicalTileId(interpretation.pairTileId);
  return pairs.some((pair) => pair.tileId === expectedPairTileId);
}
