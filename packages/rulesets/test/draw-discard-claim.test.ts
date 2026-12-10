import { describe, expect, it } from 'vitest';
import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  OpenCallTilePlacementMode,
  OriginalSeat,
  type KyokuState,
  type MatchRuleset,
} from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  applyClaimWindowCall,
  legalClaimWindowActions,
  openClaimWindowAfterDiscard,
  getStateAfterResolvingClaimWindowIfReady,
} from '../src/draw-discard/draw-discard-claim-replay.js';
import {
  getChiCallPairsFromConcealed,
  getRankOrderedChiMeldTiles,
} from '../src/draw-discard/chi-call-detection.js';
import { getPonTilesFromConcealed } from '../src/draw-discard/pon-call-detection.js';
import { drawForSeat } from '../src/draw-discard/draw-discard-replay.js';

/** Same ruleset, but open-call melds never rotate or special-case the called tile's position. */
const unrotatedOpenCallRuleset: MatchRuleset = {
  ...drawDiscardDemoRuleset,
  openCallPolicy: {
    ...drawDiscardDemoRuleset.openCallPolicy!,
    tilePlacementMode: OpenCallTilePlacementMode.Unrotated,
  },
};

describe('draw-discard open calls', () => {
  it('finds chi pairs for a numbered called tile', () => {
    const concealed = [TileId.Man3, TileId.Man4, TileId.Pin9];
    const pairs = getChiCallPairsFromConcealed(concealed, TileId.Man5);
    expect(pairs).toEqual([[TileId.Man3, TileId.Man4]]);
  });

  it('never matches a red five against another suit when finding chi pairs', () => {
    // A red 5 pin must not be treated as a rank-4 tile in the sou or man suit.
    const concealed = [TileId.Sou3, TileId.Sou4, TileId.Man3, TileId.Man4];
    expect(getChiCallPairsFromConcealed(concealed, TileId.Pin5Red)).toEqual([]);
  });

  it('never orders a red five into an unrotated meld from another suit', () => {
    expect(() => getRankOrderedChiMeldTiles(TileId.Pin5Red, [TileId.Sou3, TileId.Sou4])).toThrow();
  });

  it('orders an unrotated chi meld by rank, regardless of which tile was called', () => {
    expect(getRankOrderedChiMeldTiles(TileId.Man5, [TileId.Man3, TileId.Man4])).toEqual({
      tiles: [TileId.Man3, TileId.Man4, TileId.Man5],
      calledTileIndex: 2,
    });
    expect(getRankOrderedChiMeldTiles(TileId.Man3, [TileId.Man4, TileId.Man5])).toEqual({
      tiles: [TileId.Man3, TileId.Man4, TileId.Man5],
      calledTileIndex: 0,
    });
    expect(getRankOrderedChiMeldTiles(TileId.Man4, [TileId.Man3, TileId.Man5])).toEqual({
      tiles: [TileId.Man3, TileId.Man4, TileId.Man5],
      calledTileIndex: 1,
    });
  });

  it('places the called tile at the kamicha slot for chi, regardless of its rank', () => {
    // The called-tile slot comes from the discarder's seat relation to the caller (kamicha →
    // slot 0, toimen → slot 1, shimocha → slot 2), not the tile's rank — see
    // getCalledTileSlotIndexForSeatRelation. This ruleset's canSeatCallChi only lets kamicha call
    // chi (see "offers chi only to kamicha" below), so kamicha is the only relation exercised
    // here; Man5 is the highest rank in 3-4-5 and would sort last by rank alone, but still lands
    // at slot 0 because that's where kamicha's tile belongs.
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
    state = getStateAfterResolvingClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.South].melds;
    expect(meld).toBeDefined();
    expect(meld!.tiles).toEqual([TileId.Man5, TileId.Man3, TileId.Man4]);
    expect(meld!.calledTileIndex).toBe(0);
  });

  it('places the chi meld in rank order when the ruleset does not rotate called tiles', () => {
    // Same scenario as "places the called tile at the kamicha slot for chi" above, but on a
    // ruleset whose open-call policy is Unrotated: the meld is laid out purely by rank (Man5 is
    // highest, so it lands last), not by the discarder's seat relation to the caller.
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
      unrotatedOpenCallRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pass },
      unrotatedOpenCallRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.North,
      { kind: GameActionKind.Pass },
      unrotatedOpenCallRuleset,
    );
    state = getStateAfterResolvingClaimWindowIfReady(state, unrotatedOpenCallRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.South].melds;
    expect(meld).toBeDefined();
    expect(meld!.tiles).toEqual([TileId.Man3, TileId.Man4, TileId.Man5]);
    expect(meld!.calledTileIndex).toBe(2);
  });

  it('finds a pon using a concealed red five, not just an exact tile match', () => {
    expect(getPonTilesFromConcealed([TileId.Man5, TileId.Man5Red], TileId.Man5)).toEqual([
      TileId.Man5,
      TileId.Man5Red,
    ]);
    expect(getPonTilesFromConcealed([TileId.Man5, TileId.Man5], TileId.Man5Red)).toEqual([
      TileId.Man5,
      TileId.Man5,
    ]);
  });

  it('never matches a concealed red five against another suit for pon', () => {
    expect(getPonTilesFromConcealed([TileId.Sou5Red, TileId.Pin5], TileId.Man5)).toBeNull();
  });

  it('pons using a concealed red five and includes it in the meld tiles', () => {
    let state = createClaimWindowFixture({
      calledTile: TileId.Man5,
      discarder: OriginalSeat.East,
      southConcealed: [TileId.Man5, TileId.Man5Red],
      westConcealed: [],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Pon },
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
    state = getStateAfterResolvingClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.South].melds;
    expect(meld).toBeDefined();
    expect(meld!.tiles).toContain(TileId.Man5Red);
    expect(state.players[OriginalSeat.South].concealed).toEqual([]);
  });

  it('places a pon at the called-tile slot matching the discarder seat relation', () => {
    // West pons from East: East sits two seats ahead of West in turn order, i.e. West's toimen,
    // so the rotated tile belongs in the middle slot (index 1), not a fixed index.
    let state = createClaimWindowFixture({
      calledTile: TileId.Man3,
      discarder: OriginalSeat.East,
      southConcealed: [],
      westConcealed: [TileId.Man3, TileId.Man3],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Pass },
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
    state = getStateAfterResolvingClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.West].melds;
    expect(meld).toBeDefined();
    expect(meld!.calledTileIndex).toBe(1);
  });

  it('places a pon at the far slot when called from the caller shimocha', () => {
    // West pons from North: North plays immediately after West in turn order, i.e. West's
    // shimocha, so the rotated tile belongs in the far slot (index 2).
    let state = createClaimWindowFixture({
      calledTile: TileId.Man3,
      discarder: OriginalSeat.North,
      southConcealed: [],
      westConcealed: [TileId.Man3, TileId.Man3],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.East,
      { kind: GameActionKind.Pass },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Pass },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pon },
      drawDiscardDemoRuleset,
    );
    state = getStateAfterResolvingClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.West].melds;
    expect(meld).toBeDefined();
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

    state = getStateAfterResolvingClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    if (state.phase !== KyokuTurnPhase.Discard) {
      throw new Error('expected discard phase after pon');
    }
    expect(state.turnOriginalSeat).toBe(OriginalSeat.West);
    expect(state.players[OriginalSeat.West].melds).toHaveLength(1);
    expect(state.players[OriginalSeat.East].discards).toHaveLength(0);
  });

  it('offers chi only to kamicha (ruleset policy — canSeatCallChi, not a placement rule)', () => {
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
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: true,
  }));
  players[options.discarder].discards.push({ tile: options.calledTile, isTsumogiri: false });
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
