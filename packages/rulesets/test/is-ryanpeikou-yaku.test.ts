import { describe, expect, it } from 'vitest';
import { MeldKind, MeldedTileOrigin } from '@paifu/game-protocol';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  OriginalSeat,
  sortHand,
  type PlayerOpenMeld,
  type PlayerState,
} from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getAgariInterpretations } from '../src/draw-discard/agari/get-agari-interpretations.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  createAgariYakuContext,
  getAgariWinParamsForContext,
} from '../src/draw-discard/yaku/agari-yaku-context.js';
import { isRyanpeikouYaku } from '../src/draw-discard/yaku/is-ryanpeikou-yaku.js';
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

function isRyanpeikouYakuForWinningHand(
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
    isRyanpeikouYaku(interpretation, ruleset, context),
  );
}

type RyanpeikouYakuCase = {
  readonly label: string;
  readonly getPlayerAndWin: () => {
    readonly player: PlayerState;
    readonly isTsumo: boolean;
    readonly winningTileId: TileId;
  };
  readonly isExpected: boolean;
};

const RYANPEIKOU_YAKU_CASES: readonly RyanpeikouYakuCase[] = [
  {
    label: 'accepts double 234m and double 234p with sou7 pair',
    getPlayerAndWin: () => {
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
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.Sou7 };
    },
    isExpected: true,
  },
  {
    label: 'accepts double 234m and double 234p with honor east pair',
    getPlayerAndWin: () => {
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
        TileId.HonorEast,
        TileId.HonorEast,
      ]);
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.HonorEast };
    },
    isExpected: true,
  },
  {
    label: 'allows tsumo on a self-drawn pair tile',
    getPlayerAndWin: () => {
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
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.Sou7 };
    },
    isExpected: true,
  },
  {
    label: 'rejects an open meld',
    getPlayerAndWin: () => {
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
      ]);
      const player = eastPlayer(concealed, [
        {
          kind: MeldKind.Pon,
          tiles: [
            { origin: MeldedTileOrigin.FromHand, tileId: TileId.Sou7, isTsumogiri: false },
            { origin: MeldedTileOrigin.FromHand, tileId: TileId.Sou7, isTsumogiri: false },
            {
              origin: MeldedTileOrigin.FromDiscard,
              tileId: TileId.Sou7,
              isTsumogiri: false,
            },
          ],
        },
      ]);
      return { player, isTsumo: true, winningTileId: TileId.Sou7 };
    },
    isExpected: false,
  },
  {
    label: 'rejects chiitoitsu seven pairs with no ryanpeikou standard shape',
    getPlayerAndWin: () => {
      const concealed = sortHand(catalog, [
        TileId.Man1,
        TileId.Man1,
        TileId.Man9,
        TileId.Man9,
        TileId.Pin1,
        TileId.Pin1,
        TileId.Pin9,
        TileId.Pin9,
        TileId.Sou1,
        TileId.Sou1,
        TileId.Sou9,
        TileId.Sou9,
        TileId.HonorEast,
        TileId.HonorEast,
      ]);
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.HonorEast };
    },
    isExpected: false,
  },
  {
    label: 'rejects a triplet hand',
    getPlayerAndWin: () => {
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
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.HonorEast };
    },
    isExpected: false,
  },
  {
    label: 'rejects an incomplete hand',
    getPlayerAndWin: () => {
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
      ]);
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.Sou7 };
    },
    isExpected: false,
  },
  {
    label: 'accepts 23423434534599 case with overlapping sequences',
    getPlayerAndWin: () => {
      const concealed = sortHand(catalog, [
        TileId.Man2,
        TileId.Man3,
        TileId.Man4,
        TileId.Man2,
        TileId.Man3,
        TileId.Man4,
        TileId.Man3,
        TileId.Man4,
        TileId.Man5,
        TileId.Man3,
        TileId.Man4,
        TileId.Man5,
        TileId.Man9,
        TileId.Man9,
      ]);
      return { player: eastPlayer(concealed), isTsumo: true, winningTileId: TileId.Man9 };
    },
    isExpected: true,
  },
];

describe('isRyanpeikouYaku', () => {
  it.each(RYANPEIKOU_YAKU_CASES)('$label', ({ getPlayerAndWin, isExpected }) => {
    const { player, isTsumo, winningTileId } = getPlayerAndWin();
    expect(isRyanpeikouYakuForWinningHand(player, { isTsumo, winningTileId })).toBe(isExpected);
  });
});
