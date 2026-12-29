import { MeldKind } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import { getAgariTileCountsForHandTileIds } from '../../agari/agari-tile-counts.js';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from '../../agari/agari-canonical-tile-id.js';

export function isCpuToitoiYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  for (const meld of context.melds) {
    if (meld.kind === MeldKind.Chi) {
      return false;
    }
  }
  if (context.melds.length === 0) {
    return false;
  }
  const counts = getAgariTileCountsForHandTileIds(context.concealedTileIds, ruleset);
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const count = counts.get(canonicalTileId) ?? 0;
    if (count === 1) {
      return false;
    }
  }
  return true;
}
