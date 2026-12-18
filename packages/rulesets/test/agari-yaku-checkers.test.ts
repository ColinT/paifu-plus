import { describe, expect, it } from 'vitest';
import { MeldKind, MeldedTileOrigin, Yaku } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  OriginalSeat,
  sortHand,
} from '@paifu/riichi-core';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';
import { getAgariYakuLines } from '../src/draw-discard/yaku/get-agari-yaku-lines.js';

function eastPlayer(concealedTileIds: readonly TileId[], melds: [] = []) {
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: originalSeat === OriginalSeat.East ? [...concealedTileIds] : [],
    melds: originalSeat === OriginalSeat.East ? melds : [],
    discards: [],
    lastDrawnTile: null,
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: melds.length === 0,
  }));
  return players[OriginalSeat.East];
}

describe('agari yaku checkers', () => {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;

  it('detects all simples and closed tsumo on a closed simple hand', () => {
    const concealed = sortHand(catalog, [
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
    ]);
    const winningTileId = concealed[concealed.length - 1]!;
    const player = eastPlayer(concealed);
    const lines = getAgariYakuLines(player, {
      isTsumo: true,
      winningTileId,
      chiitoitsuMode: defaultChiitoitsuMode(),
    });
    expect(lines).toEqual([{ yaku: Yaku.ClosedTsumo, han: 1 }]);
  });

  it('uses all simples alone on open tsumo when closed tsumo does not apply', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Sou8,
    ]);
    const player = eastPlayer(concealed, [
      {
        kind: MeldKind.Pon,
        tiles: [
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.Man2,
            isTsumogiri: false,
            fromOriginalSeat: OriginalSeat.South,
          },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man2 },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man2 },
        ],
      },
    ]);
    const lines = getAgariYakuLines(player, {
      isTsumo: true,
      winningTileId: TileId.Sou8,
      chiitoitsuMode: defaultChiitoitsuMode(),
    });
    expect(lines).toEqual([{ yaku: Yaku.AllSimples, han: 1 }]);
  });

  it('detects seven pairs', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man2,
      TileId.Man3,
      TileId.Man3,
      TileId.Man4,
      TileId.Man4,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Sou7,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Sou8,
      TileId.HonorEast,
      TileId.HonorEast,
    ]);
    const player = eastPlayer(concealed);
    const lines = getAgariYakuLines(player, {
      isTsumo: true,
      winningTileId: TileId.HonorEast,
      chiitoitsuMode: defaultChiitoitsuMode(),
    });
    expect(lines.some((line) => line.yaku === Yaku.SevenPairs)).toBe(true);
  });
});
