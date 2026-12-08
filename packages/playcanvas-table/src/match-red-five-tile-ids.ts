import type { TileId } from '@paifu/game-protocol';
import { getRedFiveTileIdsForRulesetId, getRedFiveTileIdsInCatalog } from '@paifu/rulesets';

let matchRedFiveTileIdSet: ReadonlySet<TileId> = new Set();

export function bindMatchRedFiveTileIdsFromRulesetAndCatalog(
  rulesetId: string,
  tileCatalog: readonly TileId[],
): void {
  const rulesetRedFiveTileIds = getRedFiveTileIdsForRulesetId(rulesetId);
  const inCatalog = getRedFiveTileIdsInCatalog(tileCatalog, rulesetRedFiveTileIds);
  matchRedFiveTileIdSet = new Set(inCatalog);
}

export function isMatchRedFiveTileId(tileId: TileId): boolean {
  return matchRedFiveTileIdSet.has(tileId);
}
