import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  ladderYonmaDrawDiscardTileset,
  LADDER_YONMA_RED_TILE_IDS,
} from '../src/draw-discard/yonma-ladder-catalog.js';
import {
  getAkaDoraTileIdsForRuleset,
  getAkaDoraTileIdsInCatalogDefinitionIds,
  isAkaDoraTileId,
} from '../src/match-tile-variants.js';

describe('ladderYonmaDrawDiscardTileset', () => {
  it('declares aka dora tile ids on the tileset', () => {
    expect(ladderYonmaDrawDiscardTileset().akaDoraTileIds).toEqual(LADDER_YONMA_RED_TILE_IDS);
  });
});

describe('getAkaDoraTileIdsForRuleset', () => {
  it('returns ladder reds for draw/discard demo ruleset', () => {
    expect(getAkaDoraTileIdsForRuleset(drawDiscardDemoRuleset)).toEqual(LADDER_YONMA_RED_TILE_IDS);
  });
});

describe('isAkaDoraTileId', () => {
  it('matches catalog red fives', () => {
    expect(isAkaDoraTileId(TileId.Man5Red, LADDER_YONMA_RED_TILE_IDS)).toBe(true);
    expect(isAkaDoraTileId(TileId.Pin5Red, LADDER_YONMA_RED_TILE_IDS)).toBe(true);
    expect(isAkaDoraTileId(TileId.Sou5Red, LADDER_YONMA_RED_TILE_IDS)).toBe(true);
  });

  it('rejects non-red tiles', () => {
    expect(isAkaDoraTileId(TileId.Man5, LADDER_YONMA_RED_TILE_IDS)).toBe(false);
    expect(isAkaDoraTileId(TileId.Man1, LADDER_YONMA_RED_TILE_IDS)).toBe(false);
  });
});

describe('getAkaDoraTileIdsInCatalogDefinitionIds', () => {
  it('filters aka ids to catalog membership', () => {
    const catalogTileIds = ladderYonmaDrawDiscardTileset().catalog.definitionTileIds;
    expect(
      getAkaDoraTileIdsInCatalogDefinitionIds(catalogTileIds, LADDER_YONMA_RED_TILE_IDS),
    ).toEqual(LADDER_YONMA_RED_TILE_IDS);
    expect(
      getAkaDoraTileIdsInCatalogDefinitionIds(
        [TileId.Man1, TileId.Man5Red],
        LADDER_YONMA_RED_TILE_IDS,
      ),
    ).toEqual([TileId.Man5Red]);
  });
});
