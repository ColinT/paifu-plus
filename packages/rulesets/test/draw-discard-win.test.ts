import { describe, expect, it } from 'vitest';
import {
  GameActionKind,
  HandEndKind,
  KyokuTurnPhase,
  MeldKind,
  MeldedTileOrigin,
  Yaku,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  OriginalSeat,
  sortHand,
  type KyokuState,
} from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { applyTsumoWin, isPlayerAgariOnRon } from '../src/draw-discard/draw-discard-win-replay.js';
import {
  getLegalClaimWindowActions,
  openClaimWindowAfterDiscard,
} from '../src/draw-discard/draw-discard-claim-replay.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

function buildTsumoReadyState(): KyokuState {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;
  const eastOpenPon = [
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
  ] as const;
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
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
    melds: originalSeat === OriginalSeat.East ? [...eastOpenPon] : [],
    discards: [],
    lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.Sou7 : null,
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: originalSeat !== OriginalSeat.East,
  }));
  return {
    tileCatalog: catalog,
    chiitoitsuMode: drawDiscardDemoRuleset.chiitoitsuMode,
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
  };
}

describe('draw-discard wins', () => {
  it('ends the hand on tsumo with table scoring', () => {
    const state = buildTsumoReadyState();
    const ended = applyTsumoWin(state, OriginalSeat.East);
    expect(ended.phase).toBe(KyokuTurnPhase.Ended);
    if (ended.phase !== KyokuTurnPhase.Ended) {
      throw new Error('expected ended phase');
    }
    expect(ended.handEnd.kind).toBe(HandEndKind.Tsumo);
    expect(ended.handEnd.scoreText).toBe('40符3飜2600点∀');
    expect(ended.handEnd.yaku.some((line) => line.yaku === Yaku.AllTriplets)).toBe(true);
    expect(ended.handEnd.yaku.some((line) => line.yaku === Yaku.ClosedTsumo)).toBe(false);
    expect(ended.handEnd.yaku.length).toBeGreaterThan(0);
    expect(ended.handEnd.scoreDeltas.reduce((sum, delta) => sum + delta, 0)).toBe(0);
  });

  it('offers ron in the claim window when agari on the discard', () => {
    const catalog = ladderYonmaDrawDiscardTileset().catalog;
    const waiting = sortHand(catalog, [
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
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? waiting : [],
      melds: [],
      discards:
        originalSeat === OriginalSeat.East
          ? [{ tileId: TileId.HonorEast, isTsumogiri: false }]
          : [],
      lastDrawnTile: null,
      isRiichi: false,
      isOpenRiichi: false,
      isRiichiDeclaredThisTurn: false,
      isIppatsu: false,
      isMenzen: true,
    }));
    let state: KyokuState = {
      ...buildTsumoReadyState(),
      players,
      phase: KyokuTurnPhase.ClaimWindow,
      turnOriginalSeat: OriginalSeat.East,
    };
    state = openClaimWindowAfterDiscard(state, OriginalSeat.East, TileId.HonorEast);
    const south = state.players[OriginalSeat.South];
    expect(isPlayerAgariOnRon(state, OriginalSeat.South, TileId.HonorEast)).toBe(true);
    const legal = getLegalClaimWindowActions(state, OriginalSeat.South, drawDiscardDemoRuleset);
    expect(legal.some((action) => action.kind === GameActionKind.Ron)).toBe(true);
  });

  it('offers ron in the claim window with an open meld when agari on the discard', () => {
    const catalog = ladderYonmaDrawDiscardTileset().catalog;
    const southConcealed = sortHand(catalog, [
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
    ]);
    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds: originalSeat === OriginalSeat.South ? southConcealed : [],
      melds:
        originalSeat === OriginalSeat.South
          ? [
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
            ]
          : [],
      discards: [],
      lastDrawnTile: null,
      isRiichi: false,
      isOpenRiichi: false,
      isRiichiDeclaredThisTurn: false,
      isIppatsu: false,
      isMenzen: originalSeat !== OriginalSeat.South,
    }));
    let state: KyokuState = {
      ...buildTsumoReadyState(),
      players,
      phase: KyokuTurnPhase.ClaimWindow,
      turnOriginalSeat: OriginalSeat.East,
    };
    state = openClaimWindowAfterDiscard(state, OriginalSeat.East, TileId.Pin5);
    const south = state.players[OriginalSeat.South];
    expect(isPlayerAgariOnRon(state, OriginalSeat.South, TileId.Pin5)).toBe(true);
    const legal = getLegalClaimWindowActions(state, OriginalSeat.South, drawDiscardDemoRuleset);
    expect(legal.some((action) => action.kind === GameActionKind.Ron)).toBe(true);
  });
});
