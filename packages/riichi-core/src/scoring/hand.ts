/**
 * Hand helpers for scoring ({@link ScoringTile} counts, dora).
 */

import type { DoraSchemeId } from '../dora.js';
import { doraScoringTileFromIndicator } from '../dora.js';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import type { ScoringTile } from './scoring-tile.js';
import { scoringTileCounts, scoringTileFor } from './scoring-tile.js';

export function akaCount(catalog: TileCatalog, tiles: readonly TileId[]): number {
  return tiles.filter((tileId) => catalog.countsAsAkaDora(tileId)).length;
}

export function doraHanFor(
  catalog: TileCatalog,
  scheme: DoraSchemeId,
  indicators: TileId[],
  handScoringTiles: readonly ScoringTile[],
): number {
  let han = 0;
  for (const indicator of indicators) {
    const doraTile = doraScoringTileFromIndicator(catalog, indicator, scheme);
    han += handScoringTiles.filter((tile) => tile === doraTile).length;
  }
  return han;
}
