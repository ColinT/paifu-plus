import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/riichi-core';
import {
  LADDER_YONMA_CATALOG_IDS,
  LADDER_YONMA_RED_FIVE_TILE_IDS,
} from '../src/draw-discard/yonma-ladder-catalog.js';
import {
  getRedFiveTileIdsForRulesetId,
  getRedFiveTileIdsInCatalog,
  isRedFiveTileId,
} from '../src/is-red-five-tile-id.js';
import { RulesetId } from '../src/ruleset-id.js';

describe('getRedFiveTileIdsForRulesetId', () => {
  it('returns ladder yonma reds for draw-discard demo', () => {
    expect(getRedFiveTileIdsForRulesetId(RulesetId.DrawDiscardDemo)).toEqual(
      LADDER_YONMA_RED_FIVE_TILE_IDS,
    );
  });

  it('returns empty for unknown ruleset', () => {
    expect(getRedFiveTileIdsForRulesetId('unknown-ruleset')).toEqual([]);
  });
});

describe('isRedFiveTileId', () => {
  it('is true for ruleset native red five tile ids', () => {
    expect(isRedFiveTileId(TileId.Man5Red, LADDER_YONMA_RED_FIVE_TILE_IDS)).toBe(true);
    expect(isRedFiveTileId(TileId.Pin5Red, LADDER_YONMA_RED_FIVE_TILE_IDS)).toBe(true);
    expect(isRedFiveTileId(TileId.Sou5Red, LADDER_YONMA_RED_FIVE_TILE_IDS)).toBe(true);
  });

  it('is false for plain fives and other tiles', () => {
    expect(isRedFiveTileId(TileId.Man5, LADDER_YONMA_RED_FIVE_TILE_IDS)).toBe(false);
    expect(isRedFiveTileId(TileId.Man1, LADDER_YONMA_RED_FIVE_TILE_IDS)).toBe(false);
  });
});

describe('getRedFiveTileIdsInCatalog', () => {
  it('filters ruleset reds to catalog membership', () => {
    expect(
      getRedFiveTileIdsInCatalog(LADDER_YONMA_CATALOG_IDS, LADDER_YONMA_RED_FIVE_TILE_IDS),
    ).toEqual([...LADDER_YONMA_RED_FIVE_TILE_IDS]);
    expect(
      getRedFiveTileIdsInCatalog([TileId.Man1, TileId.Man5Red], LADDER_YONMA_RED_FIVE_TILE_IDS),
    ).toEqual([TileId.Man5Red]);
  });
});
