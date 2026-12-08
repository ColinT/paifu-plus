import { TileId } from '@paifu/riichi-core';
import { LADDER_YONMA_RED_FIVE_TILE_IDS } from './draw-discard/yonma-ladder-catalog.js';
import { RulesetId } from './ruleset-id.js';

export function getRedFiveTileIdsForRulesetId(rulesetId: string): readonly TileId[] {
  if (rulesetId === RulesetId.DrawDiscardDemo) {
    return LADDER_YONMA_RED_FIVE_TILE_IDS;
  }
  return [];
}

export function getRedFiveTileIdsInCatalog(
  catalog: readonly TileId[],
  redFiveTileIds: readonly TileId[],
): readonly TileId[] {
  const catalogMembership = new Set(catalog);
  const inCatalog: TileId[] = [];
  for (const tileId of redFiveTileIds) {
    if (catalogMembership.has(tileId)) {
      inCatalog.push(tileId);
    }
  }
  return inCatalog;
}

export function isRedFiveTileId(tileId: TileId, redFiveTileIds: readonly TileId[]): boolean {
  for (const redFiveTileId of redFiveTileIds) {
    if (redFiveTileId === tileId) {
      return true;
    }
  }
  return false;
}
