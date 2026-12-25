import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { getPairs } from '../src/draw-discard/agari/get-pairs.js';
import { HandTileExposure } from '../src/draw-discard/agari/hand-tile.js';

function closed(tileId: TileId) {
  return { exposure: HandTileExposure.Closed, tileId } as const;
}

describe('getPairs', () => {
  it('folds red five into plain five for one pair', () => {
    const pairs = getPairs([closed(TileId.Man5), closed(TileId.Man5Red)], drawDiscardDemoRuleset);
    expect(pairs).toEqual([{ tileId: TileId.Man5 }]);
  });

  it('returns one pair for kokushi wait shape among terminals', () => {
    const kokushiSingles = [
      TileId.Man1,
      TileId.Man9,
      TileId.Pin1,
      TileId.Pin9,
      TileId.Sou1,
      TileId.Sou9,
      TileId.HonorEast,
      TileId.HonorSouth,
      TileId.HonorWest,
      TileId.HonorNorth,
      TileId.HonorHaku,
      TileId.HonorHatsu,
    ].map((tileId) => closed(tileId));
    const pairs = getPairs(
      [...kokushiSingles, closed(TileId.HonorChun), closed(TileId.HonorChun)],
      drawDiscardDemoRuleset,
    );
    expect(pairs).toEqual([{ tileId: TileId.HonorChun }]);
  });
});
