import { describe, expect, it } from 'vitest';
import {
  KyokuTurnPhase,
  MeldKind,
  MeldedTileOrigin,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, createWall, OriginalSeat, type KyokuState } from '@paifu/riichi-core';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { getBestWinningAgariOutcome } from '../src/riichi/scoring/get-best-winning-agari-outcome.js';
import { ladderYonmaTileset } from '../src/riichi/yonma-ladder-catalog.js';

function baseKyoku(players: KyokuState['players']): KyokuState {
  const catalog = ladderYonmaTileset().catalog;
  return {
    tileCatalog: catalog,
    chiitoitsuMode: kyokuGameRuleset.chiitoitsuMode,
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: [1, 1],
    players,
    wall: createWall([TileId.Man1], {
      brokenOriginalSeat: OriginalSeat.East,
      stackIndexFromPlayerRight: 0,
    }),
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: OriginalSeat.East,
    latestDiscardOrCall: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
  };
}

const openPonRonConcealed = [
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
] as const;

const openPonMeld = [
  {
    kind: MeldKind.Pon,
    tiles: [
      { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
      { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
      { origin: MeldedTileOrigin.FromDiscard, tileId: TileId.Pin3, isTsumogiri: false },
    ],
  },
] as const;

/** Ten closed tiles after open 456m chi (ron completes 678m on Man8). */
const openChiRonConcealed = [
  TileId.Man6,
  TileId.Man7,
  TileId.Sou2,
  TileId.Sou2,
  TileId.Sou3,
  TileId.Sou4,
  TileId.Sou5,
  TileId.Sou6,
  TileId.Sou7,
  TileId.Sou8,
] as const;

const openChiMeld456Man = [
  {
    kind: MeldKind.Chi,
    tiles: [
      { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man4, isTsumogiri: false },
      { origin: MeldedTileOrigin.FromHand, tileId: TileId.Man5, isTsumogiri: false },
      { origin: MeldedTileOrigin.FromDiscard, tileId: TileId.Man6, isTsumogiri: false },
    ],
  },
] as const;

describe('getFuForStandardInterpretation (via getBestWinningAgariOutcome)', () => {
  it('scores open chi ron pinfu fu-shape at 30 fu (1 han tanyao)', () => {
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? [...openChiRonConcealed] : [],
      melds: originalSeat === OriginalSeat.South ? [...openChiMeld456Man] : [],
      discards: [],
      lastDrawnTile: null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      kyokuGameRuleset,
      baseKyoku(players),
      OriginalSeat.South,
      { isTsumo: false, winningTileId: TileId.Man8 },
      OriginalSeat.East,
    );
    expect(outcome.han).toBe(1);
    expect(outcome.fu).toBe(30);
  });
  it('scores open ron without menzen-kafu and counts open simple triplet at 2 fu', () => {
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? [...openPonRonConcealed] : [],
      melds: originalSeat === OriginalSeat.South ? [...openPonMeld] : [],
      discards: [],
      lastDrawnTile: null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      kyokuGameRuleset,
      baseKyoku(players),
      OriginalSeat.South,
      { isTsumo: false, winningTileId: TileId.Pin5 },
      OriginalSeat.East,
    );
    expect(outcome.fu).toBe(40);
  });

  it('scores menzen ron with ankan as still menzen (+10 menzen-kafu on open meld groups)', () => {
    const ankanPin3Meld = [
      {
        kind: MeldKind.Ankan,
        tiles: [
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.Pin3, isTsumogiri: false },
        ],
      },
    ] as const;
    const concealedWithAnkan = [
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
    ] as const;
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? [...concealedWithAnkan] : [],
      melds: originalSeat === OriginalSeat.South ? [...ankanPin3Meld] : [],
      discards: [],
      lastDrawnTile: null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      kyokuGameRuleset,
      baseKyoku(players),
      OriginalSeat.South,
      { isTsumo: false, winningTileId: TileId.Pin5 },
      OriginalSeat.East,
    );
    expect(outcome.fu).toBe(50);
  });

  it('scores menzen ron with +10 menzen-kafu', () => {
    const menzenConcealed = [
      TileId.Man2,
      TileId.Man2,
      TileId.Man2,
      TileId.Man4,
      TileId.Man4,
      TileId.Man4,
      TileId.Man6,
      TileId.Man7,
      TileId.Man8,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin3,
      TileId.Pin5,
    ] as const;
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? [...menzenConcealed] : [],
      melds: [],
      discards: [],
      lastDrawnTile: null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));
    const outcome = getBestWinningAgariOutcome(
      kyokuGameRuleset,
      baseKyoku(players),
      OriginalSeat.South,
      { isTsumo: false, winningTileId: TileId.Pin5 },
      OriginalSeat.East,
    );
    expect(outcome.fu).toBe(50);
  });
});
