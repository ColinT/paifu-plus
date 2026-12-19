import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { MeldKind, MeldedTileOrigin } from '@paifu/game-protocol';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  OriginalSeat,
  sortHand,
  type PlayerOpenMeld,
  type PlayerState,
} from '@paifu/riichi-core';
import { getAgariInterpretations } from '../src/draw-discard/agari/get-agari-interpretations.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  createAgariYakuContext,
  getAgariWinParamsForContext,
} from '../src/draw-discard/yaku/agari-yaku-context.js';
import { isKokushiMusouYaku } from '../src/draw-discard/yaku/is-kokushi-musou-yaku.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

const catalog = ladderYonmaDrawDiscardTileset().catalog;
const ruleset = drawDiscardDemoRuleset;

function eastPlayer(concealedTileIds: readonly TileId[], melds: readonly PlayerOpenMeld[] = []) {
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: originalSeat === OriginalSeat.East ? [...concealedTileIds] : [],
    melds: originalSeat === OriginalSeat.East ? [...melds] : [],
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

function isKokushiMusouYakuForWinningHand(
  player: PlayerState,
  options: {
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
  },
): boolean {
  const context = createAgariYakuContext(player, {
    ...options,
    chiitoitsuMode: defaultChiitoitsuMode(),
  });
  const interpretations = getAgariInterpretations(
    player,
    getAgariWinParamsForContext(context),
    context.chiitoitsuMode,
  );
  return interpretations.some((interpretation) =>
    isKokushiMusouYaku(interpretation, ruleset, context),
  );
}

describe('isKokushiMusouYaku', () => {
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
  ];

  it('accepts kokushi musou with one honor chun pair', () => {
    const concealed = sortHand(catalog, [
      ...kokushiMusouSingles,
      TileId.HonorChun,
      TileId.HonorChun,
    ]);
    const player = eastPlayer(concealed);
    expect(
      isKokushiMusouYakuForWinningHand(player, {
        isTsumo: true,
        winningTileId: TileId.HonorChun,
      }),
    ).toBe(true);
  });

  it('rejects open meld tiles', () => {
    const concealed = sortHand(catalog, [...kokushiMusouSingles, TileId.HonorChun]);
    const player = eastPlayer(concealed, [
      {
        kind: MeldKind.Pon,
        tiles: [
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorChun, isTsumogiri: false },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorChun, isTsumogiri: false },
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.HonorChun,
            isTsumogiri: false,
          },
        ],
      },
    ]);
    expect(
      isKokushiMusouYakuForWinningHand(player, {
        isTsumo: true,
        winningTileId: TileId.HonorChun,
      }),
    ).toBe(false);
  });

  it('rejects a simple tile in the hand', () => {
    const concealed = sortHand(catalog, [...kokushiMusouSingles, TileId.HonorChun, TileId.Man5]);
    const player = eastPlayer(concealed);
    expect(
      isKokushiMusouYakuForWinningHand(player, {
        isTsumo: true,
        winningTileId: TileId.Man5,
      }),
    ).toBe(false);
  });

  it('rejects when a kokushi musou type is missing', () => {
    const withoutMan9 = kokushiMusouSingles.filter((tileId) => tileId !== TileId.Man9);
    const concealed = sortHand(catalog, [...withoutMan9, TileId.HonorChun, TileId.HonorChun]);
    const player = eastPlayer(concealed);
    expect(
      isKokushiMusouYakuForWinningHand(player, {
        isTsumo: true,
        winningTileId: TileId.HonorChun,
      }),
    ).toBe(false);
  });
});
