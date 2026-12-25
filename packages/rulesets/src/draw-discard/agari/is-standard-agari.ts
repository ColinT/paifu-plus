import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { getAgariTileCountsForHandTileIds } from './agari-tile-counts.js';
import { isAgariShapeFromCounts } from './is-agari-shape-from-counts.js';

export function isStandardAgari(ruleset: DrawDiscardRuleset, context: AgariYakuContext): boolean {
  const tileIds = [...context.player.concealedTileIds];
  if (!context.isTsumo) {
    tileIds.push(context.winningTileId);
  }
  return isAgariShapeFromCounts(
    ruleset,
    getAgariTileCountsForHandTileIds(tileIds, ruleset),
    context.player.melds.length,
  );
}
