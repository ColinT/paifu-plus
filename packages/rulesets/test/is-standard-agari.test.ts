import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { defaultChiitoitsuMode, OriginalSeat, type PlayerState } from '@paifu/riichi-core';
import { isStandardAgari } from '../src/draw-discard/agari/is-standard-agari.js';

function player(concealedTileIds: readonly TileId[]): PlayerState {
  return {
    originalSeat: OriginalSeat.East,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: [...concealedTileIds],
    melds: [],
    discards: [],
    lastDrawnTile: concealedTileIds[concealedTileIds.length - 1] ?? null,
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: true,
  };
}

describe('isStandardAgari', () => {
  it('accepts a simple all-triplets plus pair tsumo hand', () => {
    const tiles = [
      TileId.Man2,
      TileId.Man2,
      TileId.Man2,
      TileId.Man5,
      TileId.Man5,
      TileId.Man5,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
      TileId.HonorEast,
      TileId.HonorEast,
    ];
    expect(isStandardAgari(player(tiles), null, defaultChiitoitsuMode())).toBe(true);
  });

  it('accepts ron when the called tile completes the hand', () => {
    const tiles = [
      TileId.Man2,
      TileId.Man2,
      TileId.Man2,
      TileId.Man5,
      TileId.Man5,
      TileId.Man5,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
      TileId.HonorEast,
    ];
    expect(isStandardAgari(player(tiles), TileId.HonorEast, defaultChiitoitsuMode())).toBe(true);
  });

  it('rejects one tile short of agari', () => {
    const tiles = [
      TileId.Man2,
      TileId.Man2,
      TileId.Man2,
      TileId.Man5,
      TileId.Man5,
      TileId.Man5,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
      TileId.HonorEast,
    ];
    expect(isStandardAgari(player(tiles), null, defaultChiitoitsuMode())).toBe(false);
  });
});
