import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { getAkaDoraHanForHandTileIds } from '../src/draw-discard/scoring/get-dora-han.js';
import { LADDER_YONMA_RED_TILE_IDS } from '../src/draw-discard/yonma-ladder-catalog.js';

describe('drawDiscardDemoRuleset.getAkaDoraHan', () => {
  it('counts ladder red fives in the winning hand', () => {
    expect(
      drawDiscardDemoRuleset.getAkaDoraHan([TileId.Pin5Red, TileId.Pin5, TileId.Man5Red]),
    ).toBe(2);
  });
});

describe('getAkaDoraHanForHandTileIds', () => {
  it('counts only listed scoring aka tile ids', () => {
    expect(
      getAkaDoraHanForHandTileIds([TileId.Man5Red, TileId.Man1], LADDER_YONMA_RED_TILE_IDS),
    ).toBe(1);
  });
});
