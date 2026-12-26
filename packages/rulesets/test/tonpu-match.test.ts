import { describe, expect, it } from 'vitest';
import { HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  KyokuEventKind,
  latestDealEvent,
  OriginalSeat,
  type HandEndSummary,
  type KyokuState,
  type MatchContext,
} from '@paifu/riichi-core';
import { DiscardSource, GameActionKind } from '@paifu/game-protocol';
import { riichiMatchEngine } from '../src/riichi/match-engine.js';
import { createRiichiStartMatchParams } from '../src/riichi/create-riichi-start-match-params.js';
import { generateRiichiDealForMatch } from '../src/riichi/generate-deal-for-match.js';
import { tonpuGameRuleset } from '../src/riichi/tonpu-ruleset.js';
import { isLadderYonmaRenchanAfterHandEnd } from '../src/riichi/is-ladder-yonma-renchan-after-hand-end.js';
import {
  getFirstPlaceOriginalSeatForMatchEnd,
  getTonpuMatchProgressAfterHandEnd,
  type TonpuMatchProgressAfterHandEnd,
} from '../src/riichi/get-tonpu-match-progress-after-hand-end.js';

function getLadderTonpuMatchProgressAfterHandEnd(
  options: Omit<Parameters<typeof getTonpuMatchProgressAfterHandEnd>[0], 'isRenchanAfterHandEnd'>,
): TonpuMatchProgressAfterHandEnd {
  return getTonpuMatchProgressAfterHandEnd({
    ...options,
    isRenchanAfterHandEnd: isLadderYonmaRenchanAfterHandEnd,
  });
}
import { replayRiichiKyoku } from '../src/riichi/replay.js';

function createEndedKyokuStub(options: {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
}): KyokuState {
  return {
    tileCatalog: tonpuGameRuleset.tileset.catalog,
    chiitoitsuMode: tonpuGameRuleset.chiitoitsuMode,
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
      payments: [],
      tenpaiSeats: [],
    },
  };
}

function createMatchContext(options: {
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly scores?: ReadonlyMap<OriginalSeat, number>;
}): MatchContext {
  const scores =
    options.scores ??
    new Map([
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

const ronHandEnd = (winner: OriginalSeat, loser: OriginalSeat): HandEndSummary => ({
  kind: HandEndKind.Ron,
  winner,
  loser,
  winningTileId: tonpuGameRuleset.tileset.catalog[0]!,
  scoreDeltas: [0, 0, 2000, -2000],
  payments: [],
  han: 1,
  fu: 30,
  scoreText: '1,000',
  yaku: [],
  winReveals: [],
});

describe('tonpu match progression', () => {
  it('renchan keeps dealer and increments honba when dealer is tenpai on exhaustive draw', () => {
    const handEnd: HandEndSummary = {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: [0, 0, 0, 0],
      payments: [],
      tenpaiSeats: [OriginalSeat.South],
    };
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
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

  it('passes dealer on exhaustive draw when dealer is noten', () => {
    const handEnd: HandEndSummary = {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: [0, 0, 0, 0],
      payments: [],
      tenpaiSeats: [OriginalSeat.West],
    };
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: new Map(
        createMatchContext({ roundIndex: 1, honba: 2, riichiSticks: 0 }).scores,
      ),
      match: createMatchContext({ roundIndex: 1, honba: 2, riichiSticks: 0 }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.South,
        round: 1,
        honba: 2,
        riichiSticks: 0,
      }),
      handEnd,
    });
    expect(progress.isMatchContinuing).toBe(true);
    expect(progress.match.roundIndex).toBe(2);
    expect(progress.match.honba).toBe(0);
    expect(progress.dealParams?.dealerOriginalSeat).toBe(OriginalSeat.West);
  });

  it('does not end during East when a seat is already at 30k before East 4 completes', () => {
    const scores = new Map([
      [OriginalSeat.East, 31_000],
      [OriginalSeat.South, 23_000],
      [OriginalSeat.West, 23_000],
      [OriginalSeat.North, 23_000],
    ]);
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 1, honba: 0, riichiSticks: 0, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.South,
        round: 1,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd: ronHandEnd(OriginalSeat.West, OriginalSeat.East),
    });
    expect(progress.isMatchContinuing).toBe(true);
    expect(progress.match.roundIndex).toBe(2);
  });

  it('extends into South 1 when East 4 ends with nobody at 30k', () => {
    const scores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 27_000],
      [OriginalSeat.North, 23_000],
    ]);
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 3, honba: 0, riichiSticks: 0, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.North,
        round: 3,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd: ronHandEnd(OriginalSeat.West, OriginalSeat.North),
    });
    expect(progress.isMatchContinuing).toBe(true);
    expect(progress.match.roundIndex).toBe(4);
    expect(progress.dealParams?.roundIndex).toBe(4);
  });

  it('ends after East 4 when someone already has 30k (no South)', () => {
    const scores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 30_000],
      [OriginalSeat.North, 20_000],
    ]);
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 3, honba: 0, riichiSticks: 0, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.North,
        round: 3,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd: ronHandEnd(OriginalSeat.West, OriginalSeat.North),
    });
    expect(progress.isMatchContinuing).toBe(false);
    expect(progress.match.roundIndex).toBe(4);
  });

  it('ends immediately when 30k is reached during South sudden death', () => {
    const scores = new Map([
      [OriginalSeat.East, 28_000],
      [OriginalSeat.South, 28_000],
      [OriginalSeat.West, 30_000],
      [OriginalSeat.North, 14_000],
    ]);
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 5, honba: 0, riichiSticks: 0, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.West,
        round: 5,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd: ronHandEnd(OriginalSeat.West, OriginalSeat.North),
    });
    expect(progress.isMatchContinuing).toBe(false);
  });

  it('ends after South 4 instead of dealing West 1', () => {
    const scores = new Map([
      [OriginalSeat.East, 26_000],
      [OriginalSeat.South, 26_000],
      [OriginalSeat.West, 26_000],
      [OriginalSeat.North, 22_000],
    ]);
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 7, honba: 0, riichiSticks: 2, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.North,
        round: 7,
        honba: 0,
        riichiSticks: 2,
      }),
      handEnd: ronHandEnd(OriginalSeat.West, OriginalSeat.North),
    });
    expect(progress.isMatchContinuing).toBe(false);
    expect(progress.match.roundIndex).toBe(8);
    expect(progress.match.riichiSticks).toBe(0);
  });

  it('awards remaining riichi sticks to first place at match end', () => {
    const scores = new Map([
      [OriginalSeat.East, 30_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 20_000],
      [OriginalSeat.North, 25_000],
    ]);
    const progress = getLadderTonpuMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 5, honba: 0, riichiSticks: 2, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.West,
        round: 5,
        honba: 0,
        riichiSticks: 2,
      }),
      handEnd: {
        kind: HandEndKind.Ryuukyoku,
        scoreDeltas: [0, 0, 0, 0],
        payments: [],
        tenpaiSeats: [],
      },
    });
    expect(progress.isMatchContinuing).toBe(false);
    expect(progress.match.scores.get(OriginalSeat.East)).toBe(32_000);
    expect(progress.match.riichiSticks).toBe(0);
  });

  it('tie for first at match end awards riichi pot by seat priority East > South > West > North', () => {
    const scores = new Map([
      [OriginalSeat.East, 27_000],
      [OriginalSeat.South, 27_000],
      [OriginalSeat.West, 21_000],
      [OriginalSeat.North, 25_000],
    ]);
    expect(getFirstPlaceOriginalSeatForMatchEnd(scores)).toBe(OriginalSeat.East);
  });

  it('replays only events after the latest deal in a multi-deal log', () => {
    const engine = riichiMatchEngine;
    const startingScores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 25_000],
      [OriginalSeat.North, 25_000],
    ]);
    const started = engine.startMatch(
      createRiichiStartMatchParams(tonpuGameRuleset, {
        seed: 'multi-deal-seed',
        opponentTedashiAnimationSeed: 'multi-deal-tedashi',
        startingScores,
      }),
      tonpuGameRuleset,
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
    const secondDeal = generateRiichiDealForMatch(tonpuGameRuleset, matchAfterFirst, {
      dealerOriginalSeat: OriginalSeat.South,
      roundIndex: 1,
      honba: 0,
      riichiSticks: 0,
      dealSeed: `${matchAfterFirst.seed}:kyoku:1:0`,
    });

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

    const state = replayRiichiKyoku(record, tonpuGameRuleset);
    expect(state.round).toBe(1);
    expect(state.dealerOriginalSeat).toBe(OriginalSeat.South);
    expect(state.phase).toBe(KyokuTurnPhase.Discard);
    expect(state.players[OriginalSeat.East].score).toBe(25_000);
    expect(latestDealEvent(record.kyokuLog)?.roundIndex).toBe(1);
  });
});
