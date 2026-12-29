import type { MatchRuleset } from '@paifu/riichi-core';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from '../../agari/agari-canonical-tile-id.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import { getAgariTileCountsForHandTileIds } from '../../agari/agari-tile-counts.js';

export function isCpuChiitoitsuYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  if (!context.isMenzen) {
    return false;
  }
  const counts = getAgariTileCountsForHandTileIds(context.concealedTileIds, ruleset);
  let pairKinds = 0;
  let distinctKinds = 0;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    if (count >= 1) {
      distinctKinds += 1;
    }
    if (count >= 2) {
      pairKinds += 1;
    }
  }
  return distinctKinds >= 7 && pairKinds >= 4;
}
