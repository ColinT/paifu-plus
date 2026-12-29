import type { MatchRuleset } from '@paifu/riichi-core';
import { isHonorAgariTile } from '../../agari/agari-tile-sets.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import { getAgariTileCountsForHandTileIds } from '../../agari/agari-tile-counts.js';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from '../../agari/agari-canonical-tile-id.js';

export function isCpuPinfuYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  if (!context.isMenzen) {
    return false;
  }
  const counts = getAgariTileCountsForHandTileIds(context.concealedTileIds, ruleset);
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    if (count >= 3) {
      return false;
    }
    if (count >= 1 && isHonorAgariTile(canonicalTileId, ruleset) && count >= 2) {
      continue;
    }
  }
  return true;
}
