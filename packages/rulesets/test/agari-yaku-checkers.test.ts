import { describe, expect, it } from 'vitest';
import { MeldKind, MeldedTileOrigin, PlayerRiichiDeclaration, Yaku } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, OriginalSeat, sortHand } from '@paifu/riichi-core';
import { getAgariInterpretations } from '../src/draw-discard/agari/get-agari-interpretations.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';
import { createAgariYakuContext } from '../src/draw-discard/yaku/agari-yaku-context.js';
import { AgariWinSituation } from '../src/draw-discard/agari/agari-win-situation.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { getYakuLinesForHighestHanAgariInterpretation } from '../src/draw-discard/yaku/get-yaku-lines-for-best-agari-interpretation.js';

function eastPlayer(
  concealedTileIds: readonly TileId[],
  melds: [] = [],
  flags: {
    readonly riichiDeclaration?: PlayerRiichiDeclaration;
    readonly isIppatsuLive?: boolean;
  } = {},
) {
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: originalSeat === OriginalSeat.East ? [...concealedTileIds] : [],
    melds: originalSeat === OriginalSeat.East ? melds : [],
    discards: [],
    lastDrawnTile: null,
    riichiDeclaration: flags.riichiDeclaration ?? PlayerRiichiDeclaration.None,
  }));
  return players[OriginalSeat.East];
}

function yakuForWinningHand(
  player: ReturnType<typeof eastPlayer>,
  winCompletion: { readonly isTsumo: boolean; readonly winningTileId: TileId },
  testOptions: {
    readonly isIppatsuLive?: boolean;
    readonly winSituation?: AgariWinSituation;
  } = {},
) {
  const context = createAgariYakuContext(player, winCompletion, testOptions);
  const interpretations = getAgariInterpretations(drawDiscardDemoRuleset, context);
  if (interpretations.length === 0) {
    return [];
  }
  return [
    ...getYakuLinesForHighestHanAgariInterpretation(
      drawDiscardDemoRuleset,
      context,
      interpretations,
    ),
  ];
}

describe('agari yaku checkers', () => {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;

  it('detects all simples and closed tsumo on a closed simple hand', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin2,
      TileId.Pin2,
    ]);
    const player = eastPlayer(concealed);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Pin2,
    });
    expect(lines).toContainEqual({ yaku: Yaku.ClosedTsumo, han: 1 });
  });

  it('uses all simples alone on open tsumo when closed tsumo does not apply', () => {
    const concealed = sortHand(catalog, [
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
      TileId.Pin5,
    ]);
    const player = eastPlayer(concealed, [
      {
        kind: MeldKind.Pon,
        tiles: [
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.Pin3,
            isTsumogiri: false,
          },
        ],
      },
    ]);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Pin5,
    });
    expect(lines).toContainEqual({ yaku: Yaku.AllSimples, han: 1 });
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
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.HonorEast,
    });
    expect(lines.some((line) => line.yaku === Yaku.SevenPairs)).toBe(true);
  });

  it('detects closed junchan on a terminal-sequence hand with a terminal pair', () => {
    const concealed = sortHand(catalog, [
      TileId.Man1,
      TileId.Man2,
      TileId.Man3,
      TileId.Man7,
      TileId.Man8,
      TileId.Man9,
      TileId.Pin1,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Pin9,
      TileId.Man9,
      TileId.Man9,
    ]);
    const player = eastPlayer(concealed);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Man9,
    });
    expect(lines).toContainEqual({ yaku: Yaku.Junchan, han: 3 });
    expect(lines.some((line) => line.yaku === Yaku.Chanta)).toBe(false);
  });

  it('detects open chanta when honors are present', () => {
    const concealed = sortHand(catalog, [
      TileId.Man1,
      TileId.Man2,
      TileId.Man3,
      TileId.Pin1,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Sou1,
      TileId.Sou2,
      TileId.Sou3,
      TileId.HonorSouth,
      TileId.HonorSouth,
    ]);
    const player = eastPlayer(concealed, [
      {
        kind: MeldKind.Pon,
        tiles: [
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.HonorEast,
            isTsumogiri: false,
            fromOriginalSeat: OriginalSeat.South,
          },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorEast },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorEast },
        ],
      },
    ]);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.HonorSouth,
    });
    expect(lines).toContainEqual({ yaku: Yaku.Chanta, han: 1 });
    expect(lines.some((line) => line.yaku === Yaku.Junchan)).toBe(false);
  });

  it('detects pinfu on a closed four-sequence menzen hand', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin2,
      TileId.Pin2,
    ]);
    const player = eastPlayer(concealed);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Pin8,
    });
    expect(lines).toContainEqual({ yaku: Yaku.Pinfu, han: 1 });
    expect(lines).toContainEqual({ yaku: Yaku.ClosedTsumo, han: 1 });
  });

  it('detects daburi riichi yaku without plain riichi line', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin2,
      TileId.Pin2,
    ]);
    const player = eastPlayer(concealed, [], {
      riichiDeclaration: PlayerRiichiDeclaration.DoubleRiichi,
    });
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Pin2,
    });
    expect(lines).toContainEqual({ yaku: Yaku.DoubleRiichi, han: 2 });
    expect(lines.some((line) => line.yaku === Yaku.Riichi)).toBe(false);
  });

  it('detects riichi and ippatsu from player flags', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin2,
      TileId.Pin2,
    ]);
    const player = eastPlayer(concealed, [], { riichiDeclaration: PlayerRiichiDeclaration.Riichi });
    const lines = yakuForWinningHand(
      player,
      {
        isTsumo: true,
        winningTileId: TileId.Pin2,
      },
      { isIppatsuLive: true },
    );
    expect(lines).toContainEqual({ yaku: Yaku.Riichi, han: 1 });
    expect(lines).toContainEqual({ yaku: Yaku.Ippatsu, han: 1 });
  });

  it('does not score ippatsu when replay scratch is not live', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin2,
      TileId.Pin2,
    ]);
    const player = eastPlayer(concealed, [], { riichiDeclaration: PlayerRiichiDeclaration.Riichi });
    const lines = yakuForWinningHand(
      player,
      { isTsumo: true, winningTileId: TileId.Pin2 },
      { isIppatsuLive: false },
    );
    expect(lines).toContainEqual({ yaku: Yaku.Riichi, han: 1 });
    expect(lines.some((line) => line.yaku === Yaku.Ippatsu)).toBe(false);
  });

  it('detects full flush without counting half flush', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man6,
      TileId.Man6,
      TileId.Man9,
      TileId.Man9,
    ]);
    const player = eastPlayer(concealed);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Man9,
    });
    expect(lines).toContainEqual({ yaku: Yaku.FullFlush, han: 6 });
    expect(lines.some((line) => line.yaku === Yaku.HalfFlush)).toBe(false);
  });

  it('detects all triplets', () => {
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
    ]);
    const player = eastPlayer(concealed, [
      {
        kind: MeldKind.Pon,
        tiles: [
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorEast },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorEast },
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.HonorEast,
            isTsumogiri: false,
            fromOriginalSeat: OriginalSeat.South,
          },
        ],
      },
    ]);
    const lines = yakuForWinningHand(player, {
      isTsumo: true,
      winningTileId: TileId.Sou7,
    });
    expect(lines).toContainEqual({ yaku: Yaku.AllTriplets, han: 2 });
    expect(lines.some((line) => line.yaku === Yaku.FourConcealedTriplets)).toBe(false);
  });

  it('detects haitei, rinshan, houtei, and chankan from win situation', () => {
    const concealed = sortHand(catalog, [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin6,
      TileId.Pin7,
      TileId.Pin8,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Pin2,
      TileId.Pin2,
    ]);
    const player = eastPlayer(concealed);
    expect(
      yakuForWinningHand(
        player,
        { isTsumo: true, winningTileId: TileId.Pin2 },
        { winSituation: AgariWinSituation.Haitei },
      ),
    ).toContainEqual({ yaku: Yaku.Haitei, han: 1 });
    expect(
      yakuForWinningHand(
        player,
        { isTsumo: true, winningTileId: TileId.Pin2 },
        { winSituation: AgariWinSituation.Rinshan },
      ),
    ).toContainEqual({ yaku: Yaku.Rinshan, han: 1 });
    const ronPlayer = eastPlayer(
      concealed.filter((tileId) => tileId !== TileId.Pin2).concat([TileId.Pin2]),
    );
    expect(
      yakuForWinningHand(
        ronPlayer,
        { isTsumo: false, winningTileId: TileId.Pin2 },
        { winSituation: AgariWinSituation.Houtei },
      ),
    ).toContainEqual({ yaku: Yaku.Houtei, han: 1 });
    expect(
      yakuForWinningHand(
        ronPlayer,
        { isTsumo: false, winningTileId: TileId.Pin2 },
        { winSituation: AgariWinSituation.Chankan },
      ),
    ).toContainEqual({ yaku: Yaku.Chankan, han: 1 });
  });
});
