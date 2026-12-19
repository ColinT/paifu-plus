import { describe, expect, it } from 'vitest';
import { sortHand } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getSequencesInterpretations } from '../src/draw-discard/agari/get-sequences-interpretations.js';
import { HandTileExposure } from '../src/draw-discard/agari/hand-tile.js';
import { getPairs } from '../src/draw-discard/agari/get-pairs.js';
import { isRyanpeikouYakuForHandTiles } from '../src/draw-discard/yaku/is-ryanpeikou-yaku.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

describe('getSequencesInterpretations', () => {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;

  it('finds four sequences for standard ryanpeikou tile multiset', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Sou7,
      TileId.Sou7,
    ]);
    const handTiles = concealed.map((tileId) => ({
      exposure: HandTileExposure.Closed,
      tileId,
    }));
    expect(getPairs(handTiles).length).toBe(7);
    const interpretations = getSequencesInterpretations(
      handTiles,
      drawDiscardDemoRuleset.chiSequences,
      drawDiscardDemoRuleset,
    );
    expect(interpretations.some((interpretation) => interpretation.length === 4)).toBe(true);
    expect(isRyanpeikouYakuForHandTiles(handTiles, drawDiscardDemoRuleset)).toBe(true);
  });
});
