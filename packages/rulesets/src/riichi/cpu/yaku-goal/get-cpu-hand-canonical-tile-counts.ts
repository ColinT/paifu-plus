import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getAgariTileCountsForHandTileIds } from '../../agari/agari-tile-counts.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';

export function getCpuHandCanonicalTileCounts(
  context: CpuOpenHandYakuContext,
  ruleset: MatchRuleset,
): Map<TileId, number> {
  const allTileIds: TileId[] = [...context.concealedTileIds];
  for (const meld of context.melds) {
    for (const meldTile of meld.tiles) {
      allTileIds.push(meldTile.tileId);
    }
  }
  return getAgariTileCountsForHandTileIds(allTileIds, ruleset);
}
