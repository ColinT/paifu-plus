import { describe, expect, it } from 'vitest';
import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  OriginalSeat,
  type KyokuState,
} from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  applyClaimWindowCall,
  legalClaimWindowActions,
  openClaimWindowAfterDiscard,
  resolveClaimWindowIfReady,
} from '../src/draw-discard/draw-discard-claim-replay.js';
import { getChiCallPairsFromConcealed } from '../src/draw-discard/chi-call-detection.js';
import { drawForSeat } from '../src/draw-discard/draw-discard-replay.js';

describe('draw-discard open calls', () => {
  it('finds chi pairs for a numbered called tile', () => {
    const concealed = [TileId.Man3, TileId.Man4, TileId.Pin9];
    const pairs = getChiCallPairsFromConcealed(concealed, TileId.Man5);
    expect(pairs).toEqual([[TileId.Man3, TileId.Man4]]);
  });

  it('marks the actually-called tile as calledTileIndex, not a fixed position', () => {
    // Called tile (Man5) is the highest rank in the sequence 3-4-5: it lands last in the
    // rank-sorted meld tiles, at index 2 — not at a seat-direction-derived index.
    let state = createClaimWindowFixture({
      calledTile: TileId.Man5,
      discarder: OriginalSeat.East,
      southConcealed: [TileId.Man3, TileId.Man4],
      westConcealed: [],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Chi, tiles: [TileId.Man3, TileId.Man4] },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pass },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.North,
      { kind: GameActionKind.Pass },
      drawDiscardDemoRuleset,
    );
    state = resolveClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.South].melds;
    expect(meld).toBeDefined();
    expect(meld!.tiles).toEqual([TileId.Man3, TileId.Man4, TileId.Man5]);
    expect(meld!.calledTileIndex).toBe(2);
  });

  it('resolves pon over chi when both seats call', () => {
    let state = createClaimWindowFixture({
      calledTile: TileId.Man3,
      discarder: OriginalSeat.East,
      southConcealed: [TileId.Man1, TileId.Man2],
      westConcealed: [TileId.Man3, TileId.Man3, TileId.Pin1],
    });

    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      {
        kind: GameActionKind.Chi,
        tiles: [TileId.Man1, TileId.Man2],
      },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pon },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.North,
      { kind: GameActionKind.Pass },
      drawDiscardDemoRuleset,
    );

    state = resolveClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    if (state.phase !== KyokuTurnPhase.Discard) {
      throw new Error('expected discard phase after pon');
    }
    expect(state.turnOriginalSeat).toBe(OriginalSeat.West);
    expect(state.players[OriginalSeat.West].melds).toHaveLength(1);
    expect(state.players[OriginalSeat.East].discards).toHaveLength(0);
  });

  it('offers chi only to kamicha', () => {
    const state = createClaimWindowFixture({
      calledTile: TileId.Man3,
      discarder: OriginalSeat.East,
      southConcealed: [TileId.Man1, TileId.Man2],
      westConcealed: [TileId.Man1, TileId.Man2],
    });
    const southLegal = legalClaimWindowActions(state, OriginalSeat.South, drawDiscardDemoRuleset);
    const westLegal = legalClaimWindowActions(state, OriginalSeat.West, drawDiscardDemoRuleset);
    expect(southLegal.some((action) => action.kind === GameActionKind.Chi)).toBe(true);
    expect(westLegal.some((action) => action.kind === GameActionKind.Chi)).toBe(false);
  });
});

function createClaimWindowFixture(options: {
  readonly calledTile: TileId;
  readonly discarder: OriginalSeat;
  readonly southConcealed: readonly TileId[];
  readonly westConcealed: readonly TileId[];
}): KyokuState {
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealed: [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichi: false,
    openRiichi: false,
    riichiDeclaredThisTurn: false,
    ippatsu: false,
    menzen: true,
  }));
  players[options.discarder].discards.push({ tile: options.calledTile, tsumogiri: false });
  players[OriginalSeat.South].concealed = [...options.southConcealed];
  players[OriginalSeat.West].concealed = [...options.westConcealed];

  const base: KyokuState = {
    tileCatalog: drawDiscardDemoRuleset.tileset.catalog,
    chiitoitsuMode: defaultChiitoitsuMode(),
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: [1, 1],
    wallBreak: { brokenCompassSeatIndex: 0, stackIndexFromPlayerRight: 0 },
    players,
    wall: [TileId.Pin1],
    deadWall: [],
    doraIndicators: [],
    uraIndicators: [],
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: options.discarder,
  };
  return openClaimWindowAfterDiscard(base, options.discarder, options.calledTile);
}
