import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, defaultChiitoitsuMode, OriginalSeat } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { HandTileExposure } from '../src/draw-discard/agari/hand-tile.js';
import { createAgariYakuContext } from '../src/draw-discard/yaku/agari-yaku-context.js';
import { isKokushiMusouYaku } from '../src/draw-discard/yaku/is-kokushi-musou-yaku.js';

function closed(tileId: TileId) {
  return { exposure: HandTileExposure.Closed, tileId } as const;
}

describe('isKokushiMusouYaku', () => {
  const ruleset = drawDiscardDemoRuleset;
  const yakuContext = createAgariYakuContext(
    createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: [],
      melds: [],
      discards: [],
      lastDrawnTile: null,
      isRiichi: false,
      isOpenRiichi: false,
      isRiichiDeclaredThisTurn: false,
      isIppatsu: false,
      isMenzen: true,
    }))[OriginalSeat.East],
    {
      isTsumo: true,
      winningTileId: TileId.Man1,
      chiitoitsuMode: defaultChiitoitsuMode(),
    },
  );

  const kokushiMusouSingles = [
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

  it('accepts kokushi musou with one honor chun pair', () => {
    const handTiles = [...kokushiMusouSingles, closed(TileId.HonorChun), closed(TileId.HonorChun)];
    expect(isKokushiMusouYaku(handTiles, ruleset, yakuContext)).toBe(true);
  });

  it('allows ron winning tile exposure on menzen kokushi', () => {
    const handTiles = [
      ...kokushiMusouSingles,
      closed(TileId.HonorChun),
      { exposure: HandTileExposure.Ron, tileId: TileId.HonorChun },
    ];
    expect(isKokushiMusouYaku(handTiles, ruleset, yakuContext)).toBe(true);
  });

  it('rejects open meld tiles', () => {
    const handTiles = [
      ...kokushiMusouSingles,
      closed(TileId.HonorChun),
      {
        exposure: HandTileExposure.Open,
        tileId: TileId.HonorChun,
        meldIndex: 0,
      },
    ];
    expect(isKokushiMusouYaku(handTiles, ruleset, yakuContext)).toBe(false);
  });

  it('rejects a simple tile in the hand', () => {
    const handTiles = [...kokushiMusouSingles, closed(TileId.HonorChun), closed(TileId.Man5)];
    expect(isKokushiMusouYaku(handTiles, ruleset, yakuContext)).toBe(false);
  });

  it('rejects when a kokushi musou type is missing', () => {
    const withoutMan9 = kokushiMusouSingles.filter((handTile) => handTile.tileId !== TileId.Man9);
    const handTiles = [...withoutMan9, closed(TileId.HonorChun), closed(TileId.HonorChun)];
    expect(isKokushiMusouYaku(handTiles, ruleset, yakuContext)).toBe(false);
  });
});
