import { isSimpleAgariTile } from '../../agari/agari-tile-sets.js';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';

export function isCpuTanyaoYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  for (const tileId of context.concealedTileIds) {
    if (!isSimpleAgariTile(tileId, ruleset)) {
      return false;
    }
  }
  for (const meld of context.melds) {
    for (const meldTile of meld.tiles) {
      if (!isSimpleAgariTile(meldTile.tileId, ruleset)) {
        return false;
      }
    }
  }
  return true;
}
