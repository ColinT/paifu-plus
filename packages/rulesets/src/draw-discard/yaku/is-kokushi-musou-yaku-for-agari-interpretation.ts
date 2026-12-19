import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getAgariHandTilesForPlayer } from '../agari/get-agari-hand-tiles-for-player.js';
import { getPairs } from '../agari/get-pairs.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isKokushiMusouYaku } from './is-kokushi-musou-yaku.js';

export function isKokushiMusouYakuForAgariInterpretation(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.ThirteenOrphans) {
    return false;
  }
  const handTiles = getAgariHandTilesForPlayer(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.isTsumo,
    context.winningTileId,
    context.player.melds,
  );
  if (!isKokushiMusouYaku(handTiles, ruleset)) {
    return false;
  }
  const pairs = getPairs(handTiles);
  const expectedPairTileId = ruleset.getAgariCanonicalTileId(interpretation.pairTileId);
  return pairs.some((pair) => pair.tileId === expectedPairTileId);
}
