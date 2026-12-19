import { describe, expect, it } from 'vitest';
import { HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  KyokuEventKind,
  latestDealEvent,
  OriginalSeat,
  type HandEndSummary,
  type KyokuState,
  type MatchRecord,
} from '@paifu/riichi-core';
import { DiscardSource, GameActionKind } from '@paifu/game-protocol';
import { drawDiscardMatchEngine } from '../src/draw-discard/draw-discard-match-engine.js';
import { generateDrawDiscardDealForMatch } from '../src/draw-discard/generate-draw-discard-deal-for-match.js';
import { drawDiscardTonpuEastRuleset } from '../src/draw-discard/draw-discard-tonpu-ruleset.js';
import { getTonpuMatchProgressAfterHandEnd } from '../src/draw-discard/get-tonpu-match-progress-after-hand-end.js';
import { replayDrawDiscardKyoku } from '../src/draw-discard/draw-discard-replay.js';

function createEndedKyokuStub(options: {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
}): KyokuState {
  return {
    tileCatalog: drawDiscardTonpuEastRuleset.tileset.catalog,
    chiitoitsuMode: drawDiscardTonpuEastRuleset.chiitoitsuMode,
    round: options.round,
    honba: options.honba,
    riichiSticks: options.riichiSticks,
    dealerOriginalSeat: options.dealerOriginalSeat,
    diceRoll: { values: [3, 4], total: 7 },
    players: {} as KyokuState['players'],
    wall: {} as KyokuState['wall'],
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    phase: KyokuTurnPhase.Ended,
    turnOriginalSeat: options.dealerOriginalSeat,
    latestDiscardOrCall: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
    handEnd: {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: [0, 0, 0, 0],
      tenpaiSeats: [],
    },
  };
}

function createMatchContext(options: {
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
}): MatchRecord['match'] {
  const scores = new Map([
    [OriginalSeat.East, 25_000],
    [OriginalSeat.South, 25_000],
    [OriginalSeat.West, 25_000],
    [OriginalSeat.North, 25_000],
  ]);
  return {
    scores,
    roundIndex: options.roundIndex,
    honba: options.honba,
    riichiSticks: options.riichiSticks,
    seed: 'tonpu-test-seed',
    opponentTedashiAnimationSeed: 'tonpu-test-tedashi',
  };
}

describe('tonpu match progression', () => {
  it('renchan keeps dealer and increments honba on exhaustive draw', () => {
    const handEnd: HandEndSummary = {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: [0, 0, 0, 0],
      tenpaiSeats: [],
    };
    const progress = getTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: new Map(
        createMatchContext({ roundIndex: 1, honba: 2, riichiSticks: 0 }).scores,
      ),
      match: createMatchContext({ roundIndex: 1, honba: 2, riichiSticks: 0 }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.South,
        round: 1,
        honba: 2,
        riichiSticks: 1,
      }),
      handEnd,
    });
    expect(progress.isMatchContinuing).toBe(true);
    expect(progress.match.roundIndex).toBe(1);
    expect(progress.match.honba).toBe(3);
    expect(progress.dealParams?.dealerOriginalSeat).toBe(OriginalSeat.South);
    expect(progress.dealParams?.riichiSticks).toBe(1);
  });

  it('non-renchan advances dealer and round with honba reset', () => {
    const handEnd: HandEndSummary = {
      kind: HandEndKind.Ron,
      winner: OriginalSeat.West,
      loser: OriginalSeat.East,
      winningTileId: drawDiscardTonpuEastRuleset.tileset.catalog[0]!,
      scoreDeltas: [0, 0, 2000, -2000],
      han: 1,
      fu: 30,
      scoreText: '1,000',
      yaku: [],
    };
    const progress = getTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: new Map(
        createMatchContext({ roundIndex: 0, honba: 1, riichiSticks: 0 }).scores,
      ),
      match: createMatchContext({ roundIndex: 0, honba: 1, riichiSticks: 0 }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.East,
        round: 0,
        honba: 1,
        riichiSticks: 0,
      }),
      handEnd,
    });
    expect(progress.isMatchContinuing).toBe(true);
    expect(progress.match.roundIndex).toBe(1);
    expect(progress.match.honba).toBe(0);
    expect(progress.dealParams?.dealerOriginalSeat).toBe(OriginalSeat.South);
  });

  it('match ends after East 4 when dealer would rotate to a fifth round index', () => {
    const handEnd: HandEndSummary = {
      kind: HandEndKind.Ron,
      winner: OriginalSeat.West,
      loser: OriginalSeat.North,
      winningTileId: drawDiscardTonpuEastRuleset.tileset.catalog[0]!,
      scoreDeltas: [0, 0, 2000, -2000],
      han: 1,
      fu: 30,
      scoreText: '1,000',
      yaku: [],
    };
    const scores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 27_000],
      [OriginalSeat.North, 23_000],
    ]);
    const progress = getTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: { ...createMatchContext({ roundIndex: 3, honba: 0, riichiSticks: 0 }), scores },
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.North,
        round: 3,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd,
    });
    expect(progress.isMatchContinuing).toBe(false);
    expect(progress.dealParams).toBeNull();
    expect(progress.match.roundIndex).toBe(4);
  });

  it('replays only events after the latest deal in a multi-deal log', () => {
    const engine = drawDiscardMatchEngine;
    const startingScores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 25_000],
      [OriginalSeat.North, 25_000],
    ]);
    const started = engine.startMatch(
      {
        seed: 'multi-deal-seed',
        opponentTedashiAnimationSeed: 'multi-deal-tedashi',
        startingScores,
      },
      drawDiscardTonpuEastRuleset,
    );
    const firstDeal = started.events[0]!;
    if (firstDeal.kind !== KyokuEventKind.Deal) {
      throw new Error('expected deal event at match start');
    }
    const staleDiscardTileId = firstDeal.concealed[OriginalSeat.East]?.[0];
    if (staleDiscardTileId === undefined) {
      throw new Error('expected east concealed tiles on first deal');
    }

    const matchAfterFirst = {
      ...started.record.match,
      roundIndex: 1,
      honba: 0,
      riichiSticks: 0,
    };
    const secondDeal = generateDrawDiscardDealForMatch(
      drawDiscardTonpuEastRuleset,
      matchAfterFirst,
      {
        dealerOriginalSeat: OriginalSeat.South,
        roundIndex: 1,
        honba: 0,
        riichiSticks: 0,
        dealSeed: `${matchAfterFirst.seed}:kyoku:1:0`,
      },
    );

    const record = {
      ...started.record,
      match: matchAfterFirst,
      kyokuLog: [
        firstDeal,
        {
          kind: KyokuEventKind.PlayerAction as const,
          seat: OriginalSeat.East,
          action: {
            kind: GameActionKind.Discard,
            tileId: staleDiscardTileId,
            source: DiscardSource.Tedashi,
          },
        },
        { kind: KyokuEventKind.HandEnd as const },
        secondDeal,
      ],
    };

    const state = replayDrawDiscardKyoku(record, drawDiscardTonpuEastRuleset);
    expect(state.round).toBe(1);
    expect(state.dealerOriginalSeat).toBe(OriginalSeat.South);
    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    expect(state.players[OriginalSeat.East].score).toBe(25_000);
    expect(latestDealEvent(record.kyokuLog)?.roundIndex).toBe(1);
  });
});
