import { describe, expect, it } from 'vitest';
import { MeldKind, MeldedTileOrigin } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { OriginalSeat, type PlayerState } from '@paifu/riichi-core';
import { createAgariYakuContext } from '../src/draw-discard/agari/agari-yaku-context.js';
import { isStandardAgari } from '../src/draw-discard/agari/is-standard-agari.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';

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

function contextForWin(
  playerState: PlayerState,
  options: { readonly isTsumo: boolean; readonly winningTileId: TileId },
) {
  return createAgariYakuContext(playerState, options);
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
    expect(
      isStandardAgari(
        drawDiscardDemoRuleset,
        contextForWin(player(tiles), {
          isTsumo: true,
          winningTileId: tiles[tiles.length - 1]!,
        }),
      ),
    ).toBe(true);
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
    expect(
      isStandardAgari(
        drawDiscardDemoRuleset,
        contextForWin(player(tiles), { isTsumo: false, winningTileId: TileId.HonorEast }),
      ),
    ).toBe(true);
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
    expect(
      isStandardAgari(
        drawDiscardDemoRuleset,
        contextForWin(player(tiles), { isTsumo: true, winningTileId: TileId.HonorEast }),
      ),
    ).toBe(false);
  });

  it('accepts ron with one open meld when the called tile is not in concealed', () => {
    const south: PlayerState = {
      ...player([]),
      concealedTileIds: [
        TileId.Man2,
        TileId.Man2,
        TileId.Man2,
        TileId.Man4,
        TileId.Man4,
        TileId.Man4,
        TileId.Man6,
        TileId.Man7,
        TileId.Man8,
        TileId.Pin5,
      ],
      isMenzen: false,
      melds: [
        {
          kind: MeldKind.Pon,
          tiles: [
            { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
            { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
            { origin: MeldedTileOrigin.FromDiscard, tileId: TileId.Pin3, isTsumogiri: false },
          ],
        },
      ],
    };
    expect(
      isStandardAgari(
        drawDiscardDemoRuleset,
        contextForWin(south, { isTsumo: false, winningTileId: TileId.Pin5 }),
      ),
    ).toBe(true);
  });
});
