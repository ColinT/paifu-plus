import { describe, expect, it } from 'vitest';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  OriginalSeat,
  sortHand,
} from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { HandTileExposure, type HandTile } from '../src/draw-discard/agari/hand-tile.js';
import { createAgariYakuContext } from '../src/draw-discard/yaku/agari-yaku-context.js';
import { isRyanpeikouYaku } from '../src/draw-discard/yaku/is-ryanpeikou-yaku.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

const catalog = ladderYonmaDrawDiscardTileset().catalog;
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

function closedHandTiles(tileIds: readonly TileId[]): readonly HandTile[] {
  return tileIds.map((tileId) => ({
    exposure: HandTileExposure.Closed,
    tileId,
  }));
}

function sortedClosedHandTiles(tileIds: readonly TileId[]): readonly HandTile[] {
  return closedHandTiles(sortHand(catalog, [...tileIds]));
}

type RyanpeikouYakuCase = {
  readonly label: string;
  readonly getHandTiles: () => readonly HandTile[];
  readonly isExpected: boolean;
};

const RYANPEIKOU_YAKU_CASES: readonly RyanpeikouYakuCase[] = [
  {
    label: 'accepts double 234m and double 234p with sou7 pair',
    getHandTiles: () =>
      sortedClosedHandTiles([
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
      ]),
    isExpected: true,
  },
  {
    label: 'accepts double 234m and double 234p with honor east pair',
    getHandTiles: () =>
      sortedClosedHandTiles([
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
      ]),
    isExpected: true,
  },
  {
    label: 'allows ron exposure on the pair tile',
    getHandTiles: () => {
      const baseTileIds = sortHand(catalog, [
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
      const handTiles: HandTile[] = baseTileIds.slice(0, -1).map((tileId) => ({
        exposure: HandTileExposure.Closed,
        tileId,
      }));
      handTiles.push({ exposure: HandTileExposure.Ron, tileId: TileId.Sou7 });
      return handTiles;
    },
    isExpected: true,
  },
  {
    label: 'allows tsumo exposure on a winning self-draw tile',
    getHandTiles: () => {
      const baseTileIds = sortHand(catalog, [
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
      const handTiles: HandTile[] = baseTileIds.slice(0, -1).map((tileId) => ({
        exposure: HandTileExposure.Closed,
        tileId,
      }));
      handTiles.push({ exposure: HandTileExposure.Tsumo, tileId: TileId.Sou7 });
      return handTiles;
    },
    isExpected: true,
  },
  {
    label: 'rejects an open meld tile',
    getHandTiles: () => {
      const closedTiles = sortedClosedHandTiles([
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
      return [
        ...closedTiles,
        {
          exposure: HandTileExposure.Open,
          tileId: TileId.Sou7,
          meldIndex: 0,
        },
      ];
    },
    isExpected: false,
  },
  {
    label: 'rejects chiitoitsu seven pairs with no four-sequence decomposition',
    getHandTiles: () =>
      sortedClosedHandTiles([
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
      ]),
    isExpected: false,
  },
  {
    label: 'rejects a triplet hand that is not seven pair groups',
    getHandTiles: () =>
      sortedClosedHandTiles([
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
      ]),
    isExpected: false,
  },
  {
    label: 'rejects when pair groups are fewer than seven',
    getHandTiles: () =>
      sortedClosedHandTiles([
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
      ]),
    isExpected: false,
  },
  {
    label: 'accepts 23423434534599 case with overlapping sequences',
    getHandTiles: () =>
      sortedClosedHandTiles([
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
      ]),
    isExpected: true,
  },
];

describe('isRyanpeikouYaku', () => {
  it.each(RYANPEIKOU_YAKU_CASES)('$label', ({ getHandTiles, isExpected }) => {
    const handTiles = getHandTiles();
    expect(isRyanpeikouYaku(handTiles, ruleset, yakuContext)).toBe(isExpected);
  });
});
