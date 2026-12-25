import { describe, expect, it } from 'vitest';
import {
  GameActionKind,
  KyokuTurnPhase,
  MeldKind,
  MeldedTileOrigin,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  OriginalSeat,
  sortHand,
  type KyokuState,
} from '@paifu/riichi-core';
import {
  getLegalClaimWindowActions,
  openClaimWindowAfterDiscard,
} from '../src/draw-discard/draw-discard-claim-replay.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  applyRonWin,
  isPlayerAgariOnRon,
  isPlayerRonLegal,
} from '../src/draw-discard/draw-discard-win-replay.js';
import { getPlayerHandDiscardTileIdsForFuriten } from '../src/draw-discard/get-player-hand-discard-tile-ids-for-furiten.js';
import { isPlayerInTileFuriten } from '../src/draw-discard/is-player-in-tile-furiten.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';

function buildRonWaitingFixture(options: {
  readonly southDiscards: KyokuState['players'][OriginalSeat]['discards'];
  readonly westMelds: KyokuState['players'][OriginalSeat]['melds'];
}): KyokuState {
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
    melds: originalSeat === OriginalSeat.West ? options.westMelds : [],
    discards:
      originalSeat === OriginalSeat.South
        ? options.southDiscards
        : originalSeat === OriginalSeat.East
          ? [{ tileId: TileId.HonorEast, isTsumogiri: false }]
          : [],
    lastDrawnTile: null,
    riichiDeclaration: PlayerRiichiDeclaration.None,
  }));
  let state: KyokuState = {
    tileCatalog: catalog,
    chiitoitsuMode: drawDiscardDemoRuleset.chiitoitsuMode,
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: [1, 1],
    players,
    wall: createWall([TileId.Pin1], {
      brokenOriginalSeat: OriginalSeat.East,
      stackIndexFromPlayerRight: 0,
    }),
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: OriginalSeat.East,
    latestDiscardOrCall: null,
  };
  return openClaimWindowAfterDiscard(state, OriginalSeat.East, TileId.HonorEast);
}

describe('tile furiten', () => {
  it('allows ron when no current wait was discarded this hand', () => {
    const state = buildRonWaitingFixture({ southDiscards: [], westMelds: [] });
    expect(
      isPlayerAgariOnRon(state, OriginalSeat.South, TileId.HonorEast, drawDiscardDemoRuleset),
    ).toBe(true);
    expect(isPlayerInTileFuriten(state, OriginalSeat.South, drawDiscardDemoRuleset)).toBe(false);
    expect(
      isPlayerRonLegal(state, OriginalSeat.South, TileId.HonorEast, drawDiscardDemoRuleset),
    ).toBe(true);
    const legal = getLegalClaimWindowActions(state, OriginalSeat.South, drawDiscardDemoRuleset);
    expect(legal.some((action) => action.kind === GameActionKind.Ron)).toBe(true);
  });

  it('blocks ron when a current wait is still on the pond', () => {
    const state = buildRonWaitingFixture({
      southDiscards: [{ tileId: TileId.HonorEast, isTsumogiri: false }],
      westMelds: [],
    });
    expect(
      isPlayerAgariOnRon(state, OriginalSeat.South, TileId.HonorEast, drawDiscardDemoRuleset),
    ).toBe(true);
    expect(isPlayerInTileFuriten(state, OriginalSeat.South, drawDiscardDemoRuleset)).toBe(true);
    expect(
      isPlayerRonLegal(state, OriginalSeat.South, TileId.HonorEast, drawDiscardDemoRuleset),
    ).toBe(false);
    const legal = getLegalClaimWindowActions(state, OriginalSeat.South, drawDiscardDemoRuleset);
    expect(legal.some((action) => action.kind === GameActionKind.Ron)).toBe(false);
  });

  it('throws when applyRonWin is attempted in tile furiten', () => {
    const state = buildRonWaitingFixture({
      southDiscards: [{ tileId: TileId.HonorEast, isTsumogiri: false }],
      westMelds: [],
    });
    const lastDiscard = { seat: OriginalSeat.East, tileId: TileId.HonorEast };
    expect(() =>
      applyRonWin(state, OriginalSeat.South, lastDiscard, drawDiscardDemoRuleset),
    ).toThrow('ron while in tile furiten');
  });

  it('blocks ron when a current wait was called off the pond', () => {
    const westMelds = [
      {
        kind: MeldKind.Pon,
        tiles: [
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorWest },
          { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorWest },
          {
            origin: MeldedTileOrigin.FromDiscard,
            tileId: TileId.HonorEast,
            isTsumogiri: false,
            fromOriginalSeat: OriginalSeat.South,
          },
        ],
      },
    ];
    const state = buildRonWaitingFixture({ southDiscards: [], westMelds });
    const handDiscards = getPlayerHandDiscardTileIdsForFuriten(state, OriginalSeat.South);
    expect(handDiscards).toContain(TileId.HonorEast);
    expect(isPlayerInTileFuriten(state, OriginalSeat.South, drawDiscardDemoRuleset)).toBe(true);
    expect(
      isPlayerRonLegal(state, OriginalSeat.South, TileId.HonorEast, drawDiscardDemoRuleset),
    ).toBe(false);
  });
});
