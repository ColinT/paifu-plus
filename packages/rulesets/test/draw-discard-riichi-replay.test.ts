import { describe, expect, it } from 'vitest';
import {
  KyokuTurnPhase,
  LatestDiscardOrCallLocationKind,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, createWall, OriginalSeat, type KyokuState } from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';
import {
  applyRiichiDeclaration,
  voidIppatsuIfDeclarerDiscards,
  voidIppatsuOnOpenCall,
} from '../src/draw-discard/draw-discard-riichi-replay.js';

function baseKyoku(overrides: Partial<KyokuState> = {}): KyokuState {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichiDeclaration: PlayerRiichiDeclaration.None,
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
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
    ...overrides,
  };
}

describe('applyRiichiDeclaration', () => {
  it('sets double riichi and ippatsu scratch before the first discard', () => {
    const state = baseKyoku();
    applyRiichiDeclaration(state, OriginalSeat.East);
    expect(state.players[OriginalSeat.East].riichiDeclaration).toBe(
      PlayerRiichiDeclaration.DoubleRiichi,
    );
    expect(state.ippatsuEligibleOriginalSeat).toBe(OriginalSeat.East);
    expect(state.riichiDeclaredThisTurnOriginalSeat).toBe(OriginalSeat.East);
  });

  it('uses plain riichi after the hand has seen a discard', () => {
    const state = baseKyoku({
      latestDiscardOrCall: {
        kind: LatestDiscardOrCallLocationKind.Pond,
        seat: OriginalSeat.East,
      },
    });
    applyRiichiDeclaration(state, OriginalSeat.South);
    expect(state.players[OriginalSeat.South].riichiDeclaration).toBe(
      PlayerRiichiDeclaration.Riichi,
    );
  });

  it('does not redeclare when already in riichi', () => {
    const state = baseKyoku();
    state.players[OriginalSeat.East].riichiDeclaration = PlayerRiichiDeclaration.Riichi;
    applyRiichiDeclaration(state, OriginalSeat.East);
    expect(state.ippatsuEligibleOriginalSeat).toBeNull();
  });
});

describe('ippatsu replay scratch', () => {
  it('voids ippatsu when the eligible seat discards', () => {
    const state = baseKyoku({ ippatsuEligibleOriginalSeat: OriginalSeat.East });
    voidIppatsuIfDeclarerDiscards(state, OriginalSeat.East);
    expect(state.ippatsuEligibleOriginalSeat).toBeNull();
  });

  it('voids ippatsu on any open call', () => {
    const state = baseKyoku({ ippatsuEligibleOriginalSeat: OriginalSeat.South });
    voidIppatsuOnOpenCall(state);
    expect(state.ippatsuEligibleOriginalSeat).toBeNull();
  });
});
