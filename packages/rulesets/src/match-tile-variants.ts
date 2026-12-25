import type { MatchRuleset, TileCatalog } from '@paifu/riichi-core';
import { TileId } from '@paifu/riichi-core';

export function getAkaDoraTileIdsInCatalog(
  catalog: TileCatalog,
  akaDoraTileIds: readonly TileId[],
): readonly TileId[] {
  return getAkaDoraTileIdsInCatalogDefinitionIds(catalog.definitionTileIds, akaDoraTileIds);
}

export function getAkaDoraTileIdsInCatalogDefinitionIds(
  catalogTileIds: readonly TileId[],
  akaDoraTileIds: readonly TileId[],
): readonly TileId[] {
  const catalogMembership = new Set(catalogTileIds);
  const inCatalog: TileId[] = [];
  for (const tileId of akaDoraTileIds) {
    if (catalogMembership.has(tileId)) {
      inCatalog.push(tileId);
    }
  }
  return inCatalog;
}

export function getAkaDoraTileIdsForRuleset(ruleset: MatchRuleset): readonly TileId[] {
  return getAkaDoraTileIdsInCatalog(ruleset.tileset.catalog, ruleset.tileset.akaDoraTileIds);
}

export function isAkaDoraTileId(tileId: TileId, akaDoraTileIds: readonly TileId[]): boolean {
  for (const akaDoraTileId of akaDoraTileIds) {
    if (akaDoraTileId === tileId) {
      return true;
    }
  }
  return false;
}
