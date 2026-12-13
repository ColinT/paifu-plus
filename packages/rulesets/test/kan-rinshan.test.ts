import { describe, expect, it } from 'vitest';
import { MeldedTileOrigin, MeldKind } from '@paifu/game-protocol';
import {
  createKyokuPlayers,
  OriginalSeat,
  type KyokuState,
  type PlayerOpenMeld,
} from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import {
  drawReplacementTileFromWallBack,
  getKanMeldCountForKyoku,
} from '../src/draw-discard/kan-rinshan.js';

describe('drawReplacementTileFromWallBack', () => {
  // Wall tiles are physically stacked two-per-stack, drawn top tile first; the two stacks here
  // are [Man1(top), Man2(bottom)] then [Man3(top), Man4(bottom)] at the tail.
  const wall = [TileId.Pin1, TileId.Pin2, TileId.Man1, TileId.Man2, TileId.Man3, TileId.Man4];

  it('takes the top tile of the tail stack first (not the literal last array entry)', () => {
    const { drawn, remaining } = drawReplacementTileFromWallBack(wall, 0);
    expect(drawn).toBe(TileId.Man3);
    expect(remaining).toEqual([TileId.Pin1, TileId.Pin2, TileId.Man1, TileId.Man2, TileId.Man4]);
  });

  it('takes the dangling bottom tile of that same stack second', () => {
    const afterFirst = drawReplacementTileFromWallBack(wall, 0);
    const { drawn, remaining } = drawReplacementTileFromWallBack(afterFirst.remaining, 1);
    expect(drawn).toBe(TileId.Man4);
    expect(remaining).toEqual([TileId.Pin1, TileId.Pin2, TileId.Man1, TileId.Man2]);
  });

  it('moves to the top of the next stack back for a third draw', () => {
    const afterFirst = drawReplacementTileFromWallBack(wall, 0);
    const afterSecond = drawReplacementTileFromWallBack(afterFirst.remaining, 1);
    const { drawn, remaining } = drawReplacementTileFromWallBack(afterSecond.remaining, 2);
    expect(drawn).toBe(TileId.Man1);
    expect(remaining).toEqual([TileId.Pin1, TileId.Pin2, TileId.Man2]);
  });

  it('throws on an empty wall', () => {
    expect(() => drawReplacementTileFromWallBack([], 0)).toThrow();
  });
});

describe('getKanMeldCountForKyoku', () => {
  function emptyPlayers() {
    return createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealed: [],
      melds: [] as PlayerOpenMeld[],
      discards: [],
      lastDrawnTile: null,
      isRiichi: false,
      isOpenRiichi: false,
      isRiichiDeclaredThisTurn: false,
      isIppatsu: false,
      isMenzen: true,
    }));
  }

  it('counts kan melds across every seat, ignoring chi and pon', () => {
    const players = emptyPlayers();
    const ankan: PlayerOpenMeld = {
      kind: MeldKind.Ankan,
      tiles: [
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man1 },
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man1 },
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man1 },
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man1 },
      ],
    };
    const pon: PlayerOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin1 },
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin1 },
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId: TileId.Pin1,
          isTsumogiri: false,
          fromOriginalSeat: OriginalSeat.South,
        },
      ],
    };
    players[OriginalSeat.East].melds = [ankan];
    players[OriginalSeat.South].melds = [pon];
    const state = { players } as unknown as KyokuState;
    expect(getKanMeldCountForKyoku(state)).toBe(1);
  });
});
