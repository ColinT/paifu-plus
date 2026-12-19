import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import { getAgariHandTilesForPlayer } from '../agari/get-agari-hand-tiles-for-player.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isRyanpeikouYaku } from './is-ryanpeikou-yaku.js';

export function isRyanpeikouYakuForAgariInterpretation(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const handTiles = getAgariHandTilesForPlayer(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.isTsumo,
    context.winningTileId,
    context.player.melds,
  );
  return isRyanpeikouYaku(handTiles, ruleset);
}
