import { isSimpleAgariTile } from '../agari/agari-tile-sets.js';
import type { HandTile } from '../agari/hand-tile.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { isKokushiMusouYaku } from './is-kokushi-musou-yaku.js';

export function isAllSimplesYaku(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
  _context: AgariYakuContext,
): boolean {
  if (isKokushiMusouYaku(handTiles, ruleset, _context)) {
    return false;
  }
  if (handTiles.length === 0) {
    return false;
  }
  return handTiles.every((handTile) => isSimpleAgariTile(handTile.tileId));
}
