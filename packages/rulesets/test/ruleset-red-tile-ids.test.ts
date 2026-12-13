import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/riichi-core';
import {
  LADDER_YONMA_CATALOG_TILE_IDS,
  LADDER_YONMA_RED_TILE_IDS,
} from '../src/draw-discard/yonma-ladder-catalog.js';
import {
  getRedTileIdsForRulesetId,
  getRedTileIdsInCatalog,
  isRedTileId,
} from '../src/ruleset-red-tile-ids.js';
import { RulesetId } from '../src/ruleset-id.js';

describe('getRedTileIdsForRulesetId', () => {
  it('returns ladder yonma reds for draw-discard demo', () => {
    expect(getRedTileIdsForRulesetId(RulesetId.DrawDiscardDemo)).toEqual(LADDER_YONMA_RED_TILE_IDS);
  });

  it('returns empty for unknown ruleset', () => {
    expect(getRedTileIdsForRulesetId('unknown-ruleset')).toEqual([]);
  });
});

describe('isRedTileId', () => {
  it('is true for ruleset red catalog tile ids', () => {
    expect(isRedTileId(TileId.Man5Red, LADDER_YONMA_RED_TILE_IDS)).toBe(true);
    expect(isRedTileId(TileId.Pin5Red, LADDER_YONMA_RED_TILE_IDS)).toBe(true);
    expect(isRedTileId(TileId.Sou5Red, LADDER_YONMA_RED_TILE_IDS)).toBe(true);
  });

  it('is false for plain counterparts and other tiles', () => {
    expect(isRedTileId(TileId.Man5, LADDER_YONMA_RED_TILE_IDS)).toBe(false);
    expect(isRedTileId(TileId.Man1, LADDER_YONMA_RED_TILE_IDS)).toBe(false);
  });
});

describe('getRedTileIdsInCatalog', () => {
  it('filters ruleset reds to catalog membership', () => {
    expect(
      getRedTileIdsInCatalog(LADDER_YONMA_CATALOG_TILE_IDS, LADDER_YONMA_RED_TILE_IDS),
    ).toEqual([...LADDER_YONMA_RED_TILE_IDS]);
    expect(
      getRedTileIdsInCatalog([TileId.Man1, TileId.Man5Red], LADDER_YONMA_RED_TILE_IDS),
    ).toEqual([TileId.Man5Red]);
  });
});
