import { describe, expect, it } from 'vitest';
import { MeldedTileOrigin, MeldKind } from '@paifu/game-protocol';
import { OriginalSeat, type PlayerOpenMeld } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import {
  getAnkanTileGroupsFromConcealed,
  getDaiminkanTileCombinationsFromConcealed,
  getKakanTileIdsForExistingPonMelds,
} from '../src/draw-discard/kan-call-detection.js';

describe('getAnkanTileGroupsFromConcealed', () => {
  it('finds a group of exactly 4 matching concealed tiles', () => {
    const concealed = [TileId.Man1, TileId.Man1, TileId.Man1, TileId.Man1, TileId.Pin9];
    expect(getAnkanTileGroupsFromConcealed(concealed)).toEqual([
      [TileId.Man1, TileId.Man1, TileId.Man1, TileId.Man1],
    ]);
  });

  it('treats a red five as part of the same ankan group as the plain fives', () => {
    const concealed = [TileId.Man5, TileId.Man5, TileId.Man5, TileId.Man5Red];
    expect(getAnkanTileGroupsFromConcealed(concealed)).toEqual([
      [TileId.Man5, TileId.Man5, TileId.Man5, TileId.Man5Red],
    ]);
  });

  it('offers no ankan when a value has fewer than 4 matching concealed tiles', () => {
    const concealed = [TileId.Man1, TileId.Man1, TileId.Man1, TileId.Pin9];
    expect(getAnkanTileGroupsFromConcealed(concealed)).toEqual([]);
  });

  it('finds every ankan group when the hand holds more than one', () => {
    const concealed = [
      TileId.Man1,
      TileId.Man1,
      TileId.Man1,
      TileId.Man1,
      TileId.Pin2,
      TileId.Pin2,
      TileId.Pin2,
      TileId.Pin2,
    ];
    expect(getAnkanTileGroupsFromConcealed(concealed)).toEqual([
      [TileId.Man1, TileId.Man1, TileId.Man1, TileId.Man1],
      [TileId.Pin2, TileId.Pin2, TileId.Pin2, TileId.Pin2],
    ]);
  });
});

describe('getDaiminkanTileCombinationsFromConcealed', () => {
  it('finds the single combination when the hand holds all 3 remaining copies', () => {
    const concealed = [TileId.Man1, TileId.Man1, TileId.Man1, TileId.Pin9];
    expect(getDaiminkanTileCombinationsFromConcealed(concealed, TileId.Man1)).toEqual([
      [TileId.Man1, TileId.Man1, TileId.Man1],
    ]);
  });

  it('offers nothing with only a partial match', () => {
    const concealed = [TileId.Man1, TileId.Man1, TileId.Pin9];
    expect(getDaiminkanTileCombinationsFromConcealed(concealed, TileId.Man1)).toEqual([]);
  });

  it('matches a called red five against plain fives in concealed', () => {
    const concealed = [TileId.Man5, TileId.Man5, TileId.Man5Red];
    expect(getDaiminkanTileCombinationsFromConcealed(concealed, TileId.Man5)).toEqual([
      [TileId.Man5, TileId.Man5, TileId.Man5Red],
    ]);
  });

  it('never matches a called red five against another suit', () => {
    const concealed = [TileId.Pin5, TileId.Pin5, TileId.Pin5];
    expect(getDaiminkanTileCombinationsFromConcealed(concealed, TileId.Man5Red)).toEqual([]);
  });
});

describe('getKakanTileIdsForExistingPonMelds', () => {
  function ponMeld(tileId: TileId): PlayerOpenMeld {
    return {
      kind: MeldKind.Pon,
      tiles: [
        { origin: MeldedTileOrigin.FromHand, tileId },
        { origin: MeldedTileOrigin.FromHand, tileId },
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId,
          isTsumogiri: false,
          fromOriginalSeat: OriginalSeat.East,
        },
      ],
    };
  }

  it('offers the matching concealed tile for an existing pon meld', () => {
    const melds = [ponMeld(TileId.Man1)];
    const concealed = [TileId.Man1, TileId.Pin9];
    expect(getKakanTileIdsForExistingPonMelds(concealed, melds)).toEqual([TileId.Man1]);
  });

  it('offers nothing when no concealed tile matches the pon', () => {
    const melds = [ponMeld(TileId.Man1)];
    const concealed = [TileId.Pin9];
    expect(getKakanTileIdsForExistingPonMelds(concealed, melds)).toEqual([]);
  });

  it('ignores non-pon melds', () => {
    const chiMeld: PlayerOpenMeld = {
      kind: MeldKind.Chi,
      tiles: [
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man1 },
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man2 },
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId: TileId.Man3,
          isTsumogiri: false,
          fromOriginalSeat: OriginalSeat.East,
        },
      ],
    };
    const concealed = [TileId.Man1];
    expect(getKakanTileIdsForExistingPonMelds(concealed, [chiMeld])).toEqual([]);
  });
});
