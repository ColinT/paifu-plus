import { describe, expect, it } from 'vitest';
import {
  ConcealedTileVisibility,
  GameActionKind,
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  MeldKind,
  MeldedTileOrigin,
} from '@paifu/game-protocol';
import {
  buildMatchSnapshotFromRecord,
  getOriginalToKyokuSeatMap,
  drawReplacementTileFromWallBack,
  getWallLiveTileIds,
  KyokuEventKind,
  mapMatchSeatBindings,
  MatchSeatBindingKind,
  OriginalSeat,
  type DealKyokuEvent,
  type MatchRecord,
} from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { narrowKanTestDrawDiscardRuleset } from '../src/draw-discard/narrow-kan-test-ruleset.js';
import {
  applyClaimWindowCall,
  openClaimWindowAfterDiscard,
  getStateAfterResolvingClaimWindowIfReady,
} from '../src/draw-discard/draw-discard-claim-replay.js';
import {
  getLegalDrawDiscardActions,
  drawForSeat,
} from '../src/draw-discard/draw-discard-replay.js';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';

const CATALOG = narrowKanTestDrawDiscardRuleset.tileset.catalog;

function buildRecordWithDeal(
  concealed: Partial<Record<OriginalSeat, readonly TileId[]>>,
  wallTileIds: readonly TileId[],
): MatchRecord {
  const dealerOriginalSeat = OriginalSeat.East;
  const deal: DealKyokuEvent = {
    kind: KyokuEventKind.Deal,
    dealerOriginalSeat,
    seatMap: getOriginalToKyokuSeatMap(dealerOriginalSeat),
    roundIndex: 0,
    honba: 0,
    riichiSticks: 0,
    diceRoll: { values: [1, 1], total: 2 },
    wallBreak: { brokenOriginalSeat: dealerOriginalSeat, stackIndexFromPlayerRight: 0 },
    concealed,
    wallTileIds,
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    seed: 'kan-test-seed',
  };
  return {
    rulesetId: narrowKanTestDrawDiscardRuleset.id,
    tileCatalog: CATALOG,
    match: {
      scores: new Map(),
      roundIndex: 0,
      honba: 0,
      riichiSticks: 0,
      seed: 'kan-test-seed',
      opponentTedashiAnimationSeed: 'kan-test-tedashi-animation',
    },
    kyokuLog: [deal],
  };
}

describe('self-turn ankan', () => {
  it('offers ankan when the dealer holds 4 matching concealed tiles, alongside discards', () => {
    const concealed: Partial<Record<OriginalSeat, readonly TileId[]>> = {
      [OriginalSeat.East]: [
        TileId.Man1,
        TileId.Man1,
        TileId.Man1,
        TileId.Man1,
        TileId.Pin9,
        TileId.Pin8,
        TileId.Pin7,
        TileId.Pin6,
        TileId.Pin5,
        TileId.Pin4,
        TileId.Pin3,
        TileId.Pin2,
        TileId.Pin1,
        TileId.Sou9,
      ],
      [OriginalSeat.South]: [],
      [OriginalSeat.West]: [],
      [OriginalSeat.North]: [],
    };
    const record = buildRecordWithDeal(concealed, [TileId.Sou1, TileId.Sou2]);
    const legal = drawDiscardMatchEngine.legalTileActions(
      record,
      OriginalSeat.East,
      narrowKanTestDrawDiscardRuleset,
    );
    const ankan = legal.find((action) => action.kind === GameActionKind.Ankan);
    expect(ankan).toBeDefined();
    if (ankan === undefined || ankan.kind !== GameActionKind.Ankan) {
      throw new Error('expected an ankan action');
    }
    expect(ankan.tileIds).toEqual([TileId.Man1, TileId.Man1, TileId.Man1, TileId.Man1]);

    const stateBeforeAnkan = drawDiscardMatchEngine.project(
      record,
      narrowKanTestDrawDiscardRuleset,
    );
    const expectedReplacement = drawReplacementTileFromWallBack(stateBeforeAnkan.wall).drawn;

    const applied = drawDiscardMatchEngine.applyPlayerAction(
      record,
      OriginalSeat.East,
      ankan,
      narrowKanTestDrawDiscardRuleset,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error('expected ankan to apply');
    const nextRecord = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
    const state = drawDiscardMatchEngine.project(nextRecord, narrowKanTestDrawDiscardRuleset);

    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    if (state.phase !== KyokuTurnPhase.Discard) throw new Error('expected discard phase');
    expect(state.turnOriginalSeat).toBe(OriginalSeat.East);
    const dealer = state.players[OriginalSeat.East];
    expect(dealer.melds).toHaveLength(1);
    expect(dealer.melds[0]!.kind).toBe(MeldKind.Ankan);
    expect(dealer.melds[0]!.tiles).toHaveLength(4);
    // Ankan removed 4 tiles from concealed, then drew one rinshan replacement back.
    expect(dealer.concealedTileIds).toHaveLength(10 + 1);
    expect(dealer.lastDrawnTile).toBe(expectedReplacement);
    expect(getWallLiveTileIds(state.wall).length).toBe(
      getWallLiveTileIds(stateBeforeAnkan.wall).length - 1,
    );
    // East can still discard normally afterward.
    const legalAfterAnkan = getLegalDrawDiscardActions(
      state,
      OriginalSeat.East,
      narrowKanTestDrawDiscardRuleset,
    );
    expect(legalAfterAnkan.some((action) => action.kind === GameActionKind.Discard)).toBe(true);

    const seatBindings = mapMatchSeatBindings(() => ({
      kind: MatchSeatBindingKind.Bound,
      playerId: 'player',
      displayName: 'Player',
    }));
    const eastSnapshot = buildMatchSnapshotFromRecord(
      narrowKanTestDrawDiscardRuleset.id,
      1,
      MatchGamePhase.InHand,
      seatBindings,
      nextRecord,
      OriginalSeat.East,
      narrowKanTestDrawDiscardRuleset,
    );
    const southSnapshot = buildMatchSnapshotFromRecord(
      narrowKanTestDrawDiscardRuleset.id,
      1,
      MatchGamePhase.InHand,
      seatBindings,
      nextRecord,
      OriginalSeat.South,
      narrowKanTestDrawDiscardRuleset,
    );
    const eastSeatOnEastView = eastSnapshot.seats[0]!;
    const eastSeatOnSouthView = southSnapshot.seats[0]!;
    if (!eastSeatOnEastView.occupied || !eastSeatOnSouthView.occupied) {
      throw new Error('expected east seat occupied');
    }
    const ownerAnkan = eastSeatOnEastView.player.melds[0]!.tiles;
    expect(ownerAnkan.every((tile) => tile.origin === MeldedTileOrigin.FromHand)).toBe(true);
    expect(
      ownerAnkan.every(
        (tile) =>
          tile.origin === MeldedTileOrigin.FromHand &&
          tile.concealedTile.kind === ConcealedTileVisibility.Shown,
      ),
    ).toBe(true);
    const opponentAnkan = eastSeatOnSouthView.player.melds[0]!.tiles;
    const hiddenCount = opponentAnkan.filter(
      (tile) =>
        tile.origin === MeldedTileOrigin.FromHand &&
        tile.concealedTile.kind === ConcealedTileVisibility.Hidden,
    ).length;
    expect(hiddenCount).toBe(2);
    expect(eastSnapshot.hand.kind).toBe(MatchSnapshotHandKind.Shown);
    if (eastSnapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
      throw new Error('expected shown hand');
    }
    expect(
      eastSnapshot.hand.concealed.every((slot) => slot.kind === ConcealedTileVisibility.Shown),
    ).toBe(true);
    expect(eastSeatOnSouthView.player.concealedTiles).toHaveLength(dealer.concealedTileIds.length);
    expect(
      eastSeatOnSouthView.player.concealedTiles!.every(
        (slot) => slot.kind === ConcealedTileVisibility.Hidden,
      ),
    ).toBe(true);
  });
});

describe('self-turn kakan', () => {
  it('upgrades an existing pon meld to a kakan using a matching concealed tile', () => {
    const concealed: Partial<Record<OriginalSeat, readonly TileId[]>> = {
      [OriginalSeat.East]: [
        TileId.Man1,
        TileId.Pin9,
        TileId.Pin8,
        TileId.Pin7,
        TileId.Pin6,
        TileId.Pin5,
        TileId.Pin4,
        TileId.Pin3,
        TileId.Pin2,
        TileId.Pin1,
        TileId.Sou9,
        TileId.Sou8,
        TileId.Sou7,
      ],
      [OriginalSeat.South]: [TileId.Man1, TileId.Man1, TileId.Man1],
      [OriginalSeat.West]: [],
      [OriginalSeat.North]: [],
    };
    const record = buildRecordWithDeal(concealed, [TileId.Sou1, TileId.Sou2]);

    // South pons East's discarded Man1 with 2 of its 3 copies, keeping the 3rd concealed to
    // later kakan — producing an existing pon meld to upgrade.
    const dealState = drawDiscardMatchEngine.project(record, narrowKanTestDrawDiscardRuleset);
    dealState.players[OriginalSeat.East].discards.push({ tileId: TileId.Man1, isTsumogiri: false });
    const afterDiscard = openClaimWindowAfterDiscard(dealState, OriginalSeat.East, TileId.Man1);
    let state = applyClaimWindowCall(
      afterDiscard,
      OriginalSeat.South,
      { kind: GameActionKind.Pon, tileIds: [TileId.Man1, TileId.Man1] },
      narrowKanTestDrawDiscardRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pass },
      narrowKanTestDrawDiscardRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.North,
      { kind: GameActionKind.Pass },
      narrowKanTestDrawDiscardRuleset,
    );
    state = getStateAfterResolvingClaimWindowIfReady(
      state,
      narrowKanTestDrawDiscardRuleset,
      drawForSeat,
    );
    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    if (state.phase !== KyokuTurnPhase.Discard) throw new Error('expected discard phase');
    expect(state.turnOriginalSeat).toBe(OriginalSeat.South);
    expect(state.players[OriginalSeat.South].melds).toHaveLength(1);
    expect(state.players[OriginalSeat.South].melds[0]!.kind).toBe(MeldKind.Pon);

    const legal = getLegalDrawDiscardActions(
      state,
      OriginalSeat.South,
      narrowKanTestDrawDiscardRuleset,
    );
    const kakan = legal.find((action) => action.kind === GameActionKind.Kakan);
    expect(kakan).toBeDefined();
    if (kakan === undefined || kakan.kind !== GameActionKind.Kakan) {
      throw new Error('expected a kakan action');
    }
    expect(kakan.tileId).toBe(TileId.Man1);
  });
});

describe('claim-window daiminkan', () => {
  it('calls daiminkan over pon and draws a replacement tile before discarding', () => {
    const concealed: Partial<Record<OriginalSeat, readonly TileId[]>> = {
      [OriginalSeat.East]: [
        TileId.Man1,
        TileId.Pin9,
        TileId.Pin8,
        TileId.Pin7,
        TileId.Pin6,
        TileId.Pin5,
        TileId.Pin4,
        TileId.Pin3,
        TileId.Pin2,
        TileId.Pin1,
        TileId.Sou9,
        TileId.Sou8,
        TileId.Sou7,
      ],
      [OriginalSeat.South]: [TileId.Man1, TileId.Man1, TileId.Man1],
      [OriginalSeat.West]: [],
      [OriginalSeat.North]: [],
    };
    const record = buildRecordWithDeal(concealed, [TileId.Sou1, TileId.Sou2]);
    const dealState = drawDiscardMatchEngine.project(record, narrowKanTestDrawDiscardRuleset);
    dealState.players[OriginalSeat.East].discards.push({ tileId: TileId.Man1, isTsumogiri: false });
    const afterDiscard = openClaimWindowAfterDiscard(dealState, OriginalSeat.East, TileId.Man1);

    const legal = getLegalDrawDiscardActions(
      afterDiscard,
      OriginalSeat.South,
      narrowKanTestDrawDiscardRuleset,
    );
    // Holding all 3 remaining copies, South could choose pon (keeping one concealed) or
    // daiminkan (using all 3) — both are legal; the open-call policy only decides which wins if
    // multiple seats call on the same discard (see getWinningClaimSeat / callKindPriorityHighestFirst).
    expect(legal.some((action) => action.kind === GameActionKind.Pon)).toBe(true);
    const daiminkan = legal.find((action) => action.kind === GameActionKind.Daiminkan);
    expect(daiminkan).toBeDefined();
    if (daiminkan === undefined || daiminkan.kind !== GameActionKind.Daiminkan) {
      throw new Error('expected a daiminkan action');
    }
    expect(daiminkan.tileIds).toEqual([TileId.Man1, TileId.Man1, TileId.Man1]);

    const expectedReplacement = drawReplacementTileFromWallBack(afterDiscard.wall).drawn;

    let state = applyClaimWindowCall(
      afterDiscard,
      OriginalSeat.South,
      daiminkan,
      narrowKanTestDrawDiscardRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.West,
      { kind: GameActionKind.Pass },
      narrowKanTestDrawDiscardRuleset,
    );
    state = applyClaimWindowCall(
      state,
      OriginalSeat.North,
      { kind: GameActionKind.Pass },
      narrowKanTestDrawDiscardRuleset,
    );
    state = getStateAfterResolvingClaimWindowIfReady(
      state,
      narrowKanTestDrawDiscardRuleset,
      drawForSeat,
    );

    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    if (state.phase !== KyokuTurnPhase.Discard) throw new Error('expected discard phase');
    expect(state.turnOriginalSeat).toBe(OriginalSeat.South);
    const south = state.players[OriginalSeat.South];
    expect(south.melds).toHaveLength(1);
    expect(south.melds[0]!.kind).toBe(MeldKind.Daiminkan);
    expect(south.melds[0]!.tiles).toHaveLength(4);
    expect(south.concealedTileIds).toHaveLength(1);
    expect(south.lastDrawnTile).toBe(expectedReplacement);
    expect(getWallLiveTileIds(state.wall).length).toBe(
      getWallLiveTileIds(afterDiscard.wall).length - 1,
    );
  });
});
