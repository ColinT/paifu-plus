import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isKokushiMusouYaku } from './is-kokushi-musou-yaku.js';

/** 門前清自摸和 */
export function isClosedTsumoAgariShape(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (isKokushiMusouYaku(handTiles, ruleset, context)) {
    return false;
  }
  if (!context.isTsumo) {
    return false;
  }
  return handTiles.every((handTile) => handTile.exposure !== HandTileExposure.Open);
}
