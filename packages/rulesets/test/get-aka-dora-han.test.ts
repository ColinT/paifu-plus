import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { getAkaDoraHanForHandTileIds } from '../src/draw-discard/scoring/get-dora-han.js';
import { LADDER_YONMA_RED_TILE_IDS } from '../src/draw-discard/yonma-ladder-catalog.js';

describe('getAkaDoraHanForHandTileIds', () => {
  it('counts each red five tile id in the hand', () => {
    expect(
      getAkaDoraHanForHandTileIds(
        [TileId.Pin5Red, TileId.Pin5, TileId.Man5Red],
        LADDER_YONMA_RED_TILE_IDS,
      ),
    ).toBe(2);
  });
});
