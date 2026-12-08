import { TileId } from '@paifu/riichi-core';
import { LADDER_YONMA_RED_TILE_IDS } from './draw-discard/yonma-ladder-catalog.js';
import { RulesetId } from './ruleset-id.js';

export function getRedTileIdsForRulesetId(rulesetId: string): readonly TileId[] {
  if (rulesetId === RulesetId.DrawDiscardDemo) {
    return LADDER_YONMA_RED_TILE_IDS;
  }
  return [];
}

export function getRedTileIdsInCatalog(
  catalog: readonly TileId[],
  redTileIds: readonly TileId[],
): readonly TileId[] {
  const catalogMembership = new Set(catalog);
  const inCatalog: TileId[] = [];
  for (const tileId of redTileIds) {
    if (catalogMembership.has(tileId)) {
      inCatalog.push(tileId);
    }
  }
  return inCatalog;
}

export function isRedTileId(tileId: TileId, redTileIds: readonly TileId[]): boolean {
  for (const redTileId of redTileIds) {
    if (redTileId === tileId) {
      return true;
    }
  }
  return false;
}
