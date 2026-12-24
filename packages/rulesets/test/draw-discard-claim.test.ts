import { describe, expect, it } from 'vitest';
import {
  GameActionKind,
  KyokuTurnPhase,
  MeldedTileOrigin,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  OpenCallTilePlacementMode,
  OriginalSeat,
  type KyokuState,
  type MatchRuleset,
  type PlayerMeldedTile,
} from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import {
  applyClaimWindowCall,
  getLegalClaimWindowActions,
  openClaimWindowAfterDiscard,
  getStateAfterResolvingClaimWindowIfReady,
} from '../src/draw-discard/draw-discard-claim-replay.js';
import {
  getChiCallPairsFromConcealed,
  getRankOrderedChiMeldTiles,
} from '../src/draw-discard/chi-call-detection.js';
import { getPonTileCombinationsFromConcealed } from '../src/draw-discard/pon-call-detection.js';
import { drawForSeat } from '../src/draw-discard/draw-discard-replay.js';

/** Same ruleset, but open-call melds never rotate or special-case the called tile's position. */
const unrotatedOpenCallRuleset: MatchRuleset = {
  ...drawDiscardDemoRuleset,
  openCallPolicy: {
    ...drawDiscardDemoRuleset.openCallPolicy!,
    tilePlacementMode: OpenCallTilePlacementMode.Unrotated,
  },
};

function fromHand(tileId: TileId): PlayerMeldedTile {
  return { origin: MeldedTileOrigin.FromHand, tileId };
}

function fromDiscard(
  tileId: TileId,
  isTsumogiri: boolean,
  fromOriginalSeat: OriginalSeat,
): PlayerMeldedTile {
  return { origin: MeldedTileOrigin.FromDiscard, tileId, isTsumogiri, fromOriginalSeat };
}

/** Finds the {@link MeldedTileOrigin.FromDiscard} tile within a meld's tiles, for assertions. */
function getCalledTileFromMeldTiles(
  tiles: readonly PlayerMeldedTile[],
): Extract<PlayerMeldedTile, { origin: MeldedTileOrigin.FromDiscard }> {
  const calledTile = tiles.find((tile) => tile.origin === MeldedTileOrigin.FromDiscard);
  if (calledTile === undefined || calledTile.origin !== MeldedTileOrigin.FromDiscard) {
    throw new Error('meld has no from-discard tile');
  }
  return calledTile;
}

describe('draw-discard open calls', () => {
  it('finds chi pairs for a numbered called tile', () => {
    const concealed = [TileId.Man3, TileId.Man4, TileId.Pin9];
    const pairs = getChiCallPairsFromConcealed(concealed, TileId.Man5);
    expect(pairs).toEqual([[TileId.Man3, TileId.Man4]]);
  });

  it('offers every distinct chi pair when a slot has both a plain and red five option', () => {
    // A called Man3 completing 3-4-5 can use either the plain or red Man5 in the hand — both
    // options must be offered, not just the first one found.
    const concealed = [TileId.Man4, TileId.Man5, TileId.Man5Red];
    expect(getChiCallPairsFromConcealed(concealed, TileId.Man3)).toEqual([
      [TileId.Man4, TileId.Man5],
      [TileId.Man4, TileId.Man5Red],
    ]);
  });

  it('never matches a red five against another suit when finding chi pairs', () => {
    // A red 5 pin must not be treated as a rank-4 tile in the sou or man suit.
    const concealed = [TileId.Sou3, TileId.Sou4, TileId.Man3, TileId.Man4];
    expect(getChiCallPairsFromConcealed(concealed, TileId.Pin5Red)).toEqual([]);
  });

  it('never orders a red five into an unrotated meld from another suit', () => {
    const calledPin5Red = fromDiscard(TileId.Pin5Red, false, OriginalSeat.East);
    expect(() => getRankOrderedChiMeldTiles(calledPin5Red, [TileId.Sou3, TileId.Sou4])).toThrow();
  });

  it('orders an unrotated chi meld by rank, regardless of which tile was called', () => {
    const calledMan5 = fromDiscard(TileId.Man5, false, OriginalSeat.East);
    const calledMan3 = fromDiscard(TileId.Man3, false, OriginalSeat.East);
    const calledMan4 = fromDiscard(TileId.Man4, false, OriginalSeat.East);
    expect(getRankOrderedChiMeldTiles(calledMan5, [TileId.Man3, TileId.Man4])).toEqual([
      fromHand(TileId.Man3),
      fromHand(TileId.Man4),
      calledMan5,
    ]);
    expect(getRankOrderedChiMeldTiles(calledMan3, [TileId.Man4, TileId.Man5])).toEqual([
      calledMan3,
      fromHand(TileId.Man4),
      fromHand(TileId.Man5),
    ]);
    expect(getRankOrderedChiMeldTiles(calledMan4, [TileId.Man3, TileId.Man5])).toEqual([
      fromHand(TileId.Man3),
      calledMan4,
      fromHand(TileId.Man5),
    ]);
  });

  it('places the called tile at the kamicha slot for chi, regardless of its rank', () => {
    // The called-tile slot comes from the discarder's seat relation to the caller (kamicha →
    // slot 0, toimen → slot 1, shimocha → slot 2), not the tile's rank — see the ruleset's
    // getCalledTileSlotIndexForSeatRelation (drawDiscardDemoRuleset delegates to the standard
    // getStandardCalledTileSlotIndexForSeatRelation). This ruleset's isChiCallLegalForSeat only lets kamicha call
    // chi (see "offers chi only to kamicha" below), so kamicha is the only relation exercised
    // here; Man5 is the highest rank in 3-4-5 and would sort last by rank alone, but still lands
    // at slot 0 because that's where kamicha's tile belongs.
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man5,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [TileId.Man3, TileId.Man4],
      westConcealedTileIds: [],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Chi, tileIds: [TileId.Man3, TileId.Man4] },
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
    expect(meld!.tiles).toEqual([
      fromDiscard(TileId.Man5, false, OriginalSeat.East),
      fromHand(TileId.Man3),
      fromHand(TileId.Man4),
    ]);
  });

  it('places the chi meld in rank order when the ruleset does not rotate called tiles', () => {
    // Same scenario as "places the called tile at the kamicha slot for chi" above, but on a
    // ruleset whose open-call policy is Unrotated: the meld is laid out purely by rank (Man5 is
    // highest, so it lands last), not by the discarder's seat relation to the caller.
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man5,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [TileId.Man3, TileId.Man4],
      westConcealedTileIds: [],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Chi, tileIds: [TileId.Man3, TileId.Man4] },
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
    expect(meld!.tiles).toEqual([
      fromHand(TileId.Man3),
      fromHand(TileId.Man4),
      fromDiscard(TileId.Man5, false, OriginalSeat.East),
    ]);
  });

  it('orders an unrotated pon by the tile catalog, not by appending the called tile last', () => {
    // Pon's three tiles share a rank, so there is no rank-order basis for placement the way chi
    // has — but they are not visually identical (Man5Red reads differently from Man5), so the
    // ruleset's own tile catalog, not "called tile goes last", decides where each copy lands.
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man5Red,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [TileId.Man5, TileId.Man5],
      westConcealedTileIds: [],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Pon, tileIds: [TileId.Man5, TileId.Man5] },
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
    // Man5Red sorts after Man5 in the catalog regardless of which copy was the called tile.
    expect(meld!.tiles).toEqual([
      fromHand(TileId.Man5),
      fromHand(TileId.Man5),
      fromDiscard(TileId.Man5Red, false, OriginalSeat.East),
    ]);
  });

  it('finds a pon using a concealed red five, not just an exact tile match', () => {
    expect(getPonTileCombinationsFromConcealed([TileId.Man5, TileId.Man5Red], TileId.Man5)).toEqual(
      [[TileId.Man5, TileId.Man5Red]],
    );
    expect(getPonTileCombinationsFromConcealed([TileId.Man5, TileId.Man5], TileId.Man5Red)).toEqual(
      [[TileId.Man5, TileId.Man5]],
    );
  });

  it('never matches a concealed red five against another suit for pon', () => {
    expect(getPonTileCombinationsFromConcealed([TileId.Sou5Red, TileId.Pin5], TileId.Man5)).toEqual(
      [],
    );
  });

  it('offers every distinct pon pair when an ankou holds a red five', () => {
    // A concealed Man5/Man5/Man5Red ankou pons a called Man5 with a genuine choice: reveal the
    // red five, or keep it hidden and pon with the two plain fives instead.
    const combinations = getPonTileCombinationsFromConcealed(
      [TileId.Man5, TileId.Man5, TileId.Man5Red],
      TileId.Man5,
    );
    expect(combinations).toEqual([
      [TileId.Man5, TileId.Man5],
      [TileId.Man5, TileId.Man5Red],
    ]);
  });

  it('pons using a concealed red five and includes it in the meld tiles', () => {
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man5,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [TileId.Man5, TileId.Man5Red],
      westConcealedTileIds: [],
    });
    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      { kind: GameActionKind.Pon, tileIds: [TileId.Man5, TileId.Man5Red] },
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
    expect(meld!.tiles.map((tile) => tile.tileId)).toContain(TileId.Man5Red);
    expect(state.players[OriginalSeat.South].concealedTileIds).toEqual([]);
  });

  it('places a pon at the called-tile slot matching the discarder seat relation', () => {
    // West pons from East: East sits two seats ahead of West in turn order, i.e. West's toimen,
    // so the rotated tile belongs in the middle slot (index 1), not a fixed index.
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man3,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [],
      westConcealedTileIds: [TileId.Man3, TileId.Man3],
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
      { kind: GameActionKind.Pon, tileIds: [TileId.Man3, TileId.Man3] },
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
    expect(meld!.tiles.indexOf(getCalledTileFromMeldTiles(meld!.tiles))).toBe(1);
  });

  it('places a pon at the far slot when called from the caller shimocha', () => {
    // West pons from North: North plays immediately after West in turn order, i.e. West's
    // shimocha, so the rotated tile belongs in the far slot (index 2).
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man3,
      discarder: OriginalSeat.North,
      southConcealedTileIds: [],
      westConcealedTileIds: [TileId.Man3, TileId.Man3],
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
      { kind: GameActionKind.Pon, tileIds: [TileId.Man3, TileId.Man3] },
      drawDiscardDemoRuleset,
    );
    state = getStateAfterResolvingClaimWindowIfReady(state, drawDiscardDemoRuleset, drawForSeat);
    const [meld] = state.players[OriginalSeat.West].melds;
    expect(meld).toBeDefined();
    expect(meld!.tiles.indexOf(getCalledTileFromMeldTiles(meld!.tiles))).toBe(2);
  });

  it('resolves pon over chi when both seats call', () => {
    let state = createClaimWindowFixture({
      calledTileId: TileId.Man3,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [TileId.Man1, TileId.Man2],
      westConcealedTileIds: [TileId.Man3, TileId.Man3, TileId.Pin1],
    });

    state = applyClaimWindowCall(
      state,
      OriginalSeat.South,
      {
        kind: GameActionKind.Chi,
        tileIds: [TileId.Man1, TileId.Man2],
      },
      drawDiscardDemoRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pon, tileIds: [TileId.Man3, TileId.Man3] },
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

  it('offers chi only to kamicha (ruleset policy — isChiCallLegalForSeat, not a placement rule)', () => {
    const state = createClaimWindowFixture({
      calledTileId: TileId.Man3,
      discarder: OriginalSeat.East,
      southConcealedTileIds: [TileId.Man1, TileId.Man2],
      westConcealedTileIds: [TileId.Man1, TileId.Man2],
    });
    const southLegal = getLegalClaimWindowActions(
      state,
      OriginalSeat.South,
      drawDiscardDemoRuleset,
    );
    const westLegal = getLegalClaimWindowActions(state, OriginalSeat.West, drawDiscardDemoRuleset);
    expect(southLegal.some((action) => action.kind === GameActionKind.Chi)).toBe(true);
    expect(westLegal.some((action) => action.kind === GameActionKind.Chi)).toBe(false);
  });
});

function createClaimWindowFixture(options: {
  readonly calledTileId: TileId;
  readonly discarder: OriginalSeat;
  readonly southConcealedTileIds: readonly TileId[];
  readonly westConcealedTileIds: readonly TileId[];
}): KyokuState {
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
  players[options.discarder].discards.push({ tileId: options.calledTileId, isTsumogiri: false });
  players[OriginalSeat.South].concealedTileIds = [...options.southConcealedTileIds];
  players[OriginalSeat.West].concealedTileIds = [...options.westConcealedTileIds];

  const base: KyokuState = {
    tileCatalog: drawDiscardDemoRuleset.tileset.catalog,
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
    turnOriginalSeat: options.discarder,
  };
  return openClaimWindowAfterDiscard(base, options.discarder, options.calledTileId);
}
