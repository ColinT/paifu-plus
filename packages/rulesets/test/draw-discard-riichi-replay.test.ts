import { describe, expect, it } from 'vitest';
import {
  DiscardSource,
  GameActionKind,
  HandEndKind,
  KyokuTurnPhase,
  LatestDiscardOrCallLocationKind,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  getOriginalToKyokuSeatMap,
  KyokuEventKind,
  OriginalSeat,
  sortHand,
  type DealKyokuEvent,
  type KyokuState,
  type MatchRecord,
} from '@paifu/riichi-core';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';
import { ladderYonmaDrawDiscardTileset } from '../src/draw-discard/yonma-ladder-catalog.js';
import {
  applyRiichiDeclaration,
  voidIppatsuIfDeclarerDiscards,
  voidIppatsuOnOpenCall,
} from '../src/draw-discard/draw-discard-riichi-replay.js';
import { getLegalDrawDiscardActions } from '../src/draw-discard/draw-discard-replay.js';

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
    wall: createWall(
      [TileId.Man1, TileId.Man2, TileId.Man3, TileId.Man4, TileId.Man5, TileId.Man6],
      {
        brokenOriginalSeat: OriginalSeat.East,
        stackIndexFromPlayerRight: 0,
      },
    ),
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

const TENPAI_AFTER_MAN1_DISCARD: readonly TileId[] = [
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
  TileId.Man1,
];

function tenpaiRiichiState(): KyokuState {
  const catalog = ladderYonmaDrawDiscardTileset().catalog;
  const concealed = sortHand(catalog, [...TENPAI_AFTER_MAN1_DISCARD]);
  const state = baseKyoku();
  state.players[OriginalSeat.East].concealedTileIds = concealed;
  state.players[OriginalSeat.East].lastDrawnTile = TileId.Man1;
  return state;
}

function buildDealRecord(concealed: Partial<Record<OriginalSeat, readonly TileId[]>>): MatchRecord {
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
    wallTileIds: [],
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    seed: 'riichi-declare-seed',
  };
  return {
    rulesetId: drawDiscardDemoRuleset.id,
    tileCatalog: drawDiscardDemoRuleset.tileset.catalog,
    match: {
      scores: new Map(),
      roundIndex: 0,
      honba: 0,
      riichiSticks: 0,
      seed: 'riichi-declare-seed',
      opponentTedashiAnimationSeed: 'riichi-declare-animation',
    },
    kyokuLog: [deal],
  };
}

function passClaimWindow(record: MatchRecord): MatchRecord {
  let nextRecord = record;
  for (const originalSeat of [OriginalSeat.South, OriginalSeat.West, OriginalSeat.North]) {
    const legal = drawDiscardMatchEngine.legalTileActions(
      nextRecord,
      originalSeat,
      drawDiscardDemoRuleset,
    );
    const passAction = legal.find((action) => action.kind === GameActionKind.Pass);
    if (passAction === undefined) {
      continue;
    }
    const applied = drawDiscardMatchEngine.applyPlayerAction(
      nextRecord,
      originalSeat,
      passAction,
      drawDiscardDemoRuleset,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      throw new Error('expected claim pass to apply');
    }
    nextRecord = { ...nextRecord, kyokuLog: [...nextRecord.kyokuLog, ...applied.events] };
  }
  let implicit = drawDiscardMatchEngine.nextImplicitAction(nextRecord, drawDiscardDemoRuleset);
  while (implicit !== null) {
    nextRecord = { ...nextRecord, kyokuLog: [...nextRecord.kyokuLog, ...implicit] };
    implicit = drawDiscardMatchEngine.nextImplicitAction(nextRecord, drawDiscardDemoRuleset);
  }
  return nextRecord;
}

describe('riichi declare discard and sticks', () => {
  it('offers riichi when discarding Man1 leaves tenpai', () => {
    const legal = getLegalDrawDiscardActions(
      tenpaiRiichiState(),
      OriginalSeat.East,
      drawDiscardDemoRuleset,
    );
    expect(
      legal.some(
        (action) =>
          action.kind === GameActionKind.Riichi &&
          action.tileId === TileId.Man1 &&
          action.source === DiscardSource.Tsumogiri,
      ),
    ).toBe(true);
  });

  it('declares riichi, discards, and pays the stick after the claim window', () => {
    let record = buildDealRecord({
      [OriginalSeat.East]: TENPAI_AFTER_MAN1_DISCARD,
      [OriginalSeat.South]: [],
      [OriginalSeat.West]: [],
      [OriginalSeat.North]: [],
    });
    const legal = drawDiscardMatchEngine.legalTileActions(
      record,
      OriginalSeat.East,
      drawDiscardDemoRuleset,
    );
    const riichi = legal.find(
      (action) => action.kind === GameActionKind.Riichi && action.tileId === TileId.Man1,
    );
    expect(riichi).toBeDefined();
    if (riichi === undefined) {
      throw new Error('expected riichi action');
    }
    const applied = drawDiscardMatchEngine.applyPlayerAction(
      record,
      OriginalSeat.East,
      riichi,
      drawDiscardDemoRuleset,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      throw new Error('expected riichi to apply');
    }
    record = { ...record, kyokuLog: [...record.kyokuLog, ...applied.events] };
    let state = drawDiscardMatchEngine.project(record, drawDiscardDemoRuleset);
    expect(state.players[OriginalSeat.East].riichiDeclaration).toBe(
      PlayerRiichiDeclaration.DoubleRiichi,
    );
    expect(state.riichiSticks).toBe(0);
    expect(state.players[OriginalSeat.East].score).toBe(25_000);

    record = passClaimWindow(record);
    state = drawDiscardMatchEngine.project(record, drawDiscardDemoRuleset);
    expect(state.riichiSticks).toBe(1);
    expect(state.players[OriginalSeat.East].score).toBe(24_000);
    expect(state.ippatsuEligibleOriginalSeat).toBe(OriginalSeat.East);
  });

  it('reverts riichi and skips the stick when the declaration discard is ronned', () => {
    const southWaiting: readonly TileId[] = [
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Pin2,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Sou2,
      TileId.Sou3,
      TileId.Sou4,
      TileId.Sou6,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Man1,
    ];
    let record = buildDealRecord({
      [OriginalSeat.East]: TENPAI_AFTER_MAN1_DISCARD,
      [OriginalSeat.South]: southWaiting,
      [OriginalSeat.West]: [],
      [OriginalSeat.North]: [],
    });
    const riichi = drawDiscardMatchEngine
      .legalTileActions(record, OriginalSeat.East, drawDiscardDemoRuleset)
      .find((action) => action.kind === GameActionKind.Riichi && action.tileId === TileId.Man1);
    expect(riichi).toBeDefined();
    if (riichi === undefined) {
      throw new Error('expected riichi action');
    }
    const declared = drawDiscardMatchEngine.applyPlayerAction(
      record,
      OriginalSeat.East,
      riichi,
      drawDiscardDemoRuleset,
    );
    expect(declared.ok).toBe(true);
    if (!declared.ok) {
      throw new Error('expected riichi to apply');
    }
    record = { ...record, kyokuLog: [...record.kyokuLog, ...declared.events] };
    const ron = drawDiscardMatchEngine
      .legalTileActions(record, OriginalSeat.South, drawDiscardDemoRuleset)
      .find((action) => action.kind === GameActionKind.Ron);
    expect(ron).toBeDefined();
    if (ron === undefined) {
      throw new Error('expected ron on riichi discard');
    }
    const ronned = drawDiscardMatchEngine.applyPlayerAction(
      record,
      OriginalSeat.South,
      ron,
      drawDiscardDemoRuleset,
    );
    expect(ronned.ok).toBe(true);
    if (!ronned.ok) {
      throw new Error('expected ron to apply');
    }
    record = { ...record, kyokuLog: [...record.kyokuLog, ...ronned.events] };
    record = passClaimWindow(record);
    const state = drawDiscardMatchEngine.project(record, drawDiscardDemoRuleset);
    expect(state.phase).toBe(KyokuTurnPhase.Ended);
    if (state.phase !== KyokuTurnPhase.Ended) {
      throw new Error('expected ended phase');
    }
    expect(state.handEnd.kind).toBe(HandEndKind.Ron);
    expect(state.players[OriginalSeat.East].riichiDeclaration).toBe(PlayerRiichiDeclaration.None);
    expect(state.riichiSticks).toBe(0);
  });
});
