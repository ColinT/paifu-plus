import { describe, expect, it } from 'vitest';
import { HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  OriginalSeat,
  type HandEndSummary,
  type KyokuState,
  type MatchContext,
} from '@paifu/riichi-core';
import { hanchanGameRuleset } from '../src/riichi/hanchan-ruleset.js';
import { isLadderYonmaRenchanAfterHandEnd } from '../src/riichi/is-ladder-yonma-renchan-after-hand-end.js';
import {
  getHanchanMatchProgressAfterHandEnd,
  type TonpuMatchProgressAfterHandEnd,
} from '../src/riichi/get-tonpu-match-progress-after-hand-end.js';

function getLadderHanchanMatchProgressAfterHandEnd(
  options: Omit<Parameters<typeof getHanchanMatchProgressAfterHandEnd>[0], 'isRenchanAfterHandEnd'>,
): TonpuMatchProgressAfterHandEnd {
  return getHanchanMatchProgressAfterHandEnd({
    ...options,
    isRenchanAfterHandEnd: isLadderYonmaRenchanAfterHandEnd,
  });
}

function createEndedKyokuStub(options: {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
}): KyokuState {
  return {
    tileCatalog: hanchanGameRuleset.tileset.catalog,
    chiitoitsuMode: hanchanGameRuleset.chiitoitsuMode,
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
    seed: 'hanchan-test-seed',
    opponentTedashiAnimationSeed: 'hanchan-test-tedashi',
  };
}

const ronHandEnd = (winner: OriginalSeat, loser: OriginalSeat): HandEndSummary => ({
  kind: HandEndKind.Ron,
  winner,
  loser,
  winningTileId: hanchanGameRuleset.tileset.catalog[0]!,
  scoreDeltas: [0, 0, 2000, -2000],
  payments: [],
  han: 1,
  fu: 30,
  scoreText: '1,000',
  yaku: [],
  winReveals: [],
});

describe('hanchan yonma match progression', () => {
  it('continues into South 1 after East 4 when someone already has 30k', () => {
    const scores = new Map([
      [OriginalSeat.East, 25_000],
      [OriginalSeat.South, 25_000],
      [OriginalSeat.West, 30_000],
      [OriginalSeat.North, 20_000],
    ]);
    const progress = getLadderHanchanMatchProgressAfterHandEnd({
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

  it('continues South when 30k is reached before South 4 ends', () => {
    const scores = new Map([
      [OriginalSeat.East, 28_000],
      [OriginalSeat.South, 28_000],
      [OriginalSeat.West, 30_000],
      [OriginalSeat.North, 14_000],
    ]);
    const progress = getLadderHanchanMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 5, honba: 0, riichiSticks: 0, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.West,
        round: 5,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd: ronHandEnd(OriginalSeat.East, OriginalSeat.North),
    });
    expect(progress.isMatchContinuing).toBe(true);
    expect(progress.match.roundIndex).toBe(6);
  });

  it('ends after South 4 instead of dealing West 1', () => {
    const scores = new Map([
      [OriginalSeat.East, 26_000],
      [OriginalSeat.South, 26_000],
      [OriginalSeat.West, 26_000],
      [OriginalSeat.North, 22_000],
    ]);
    const progress = getLadderHanchanMatchProgressAfterHandEnd({
      matchBeforeScores: scores,
      match: createMatchContext({ roundIndex: 7, honba: 0, riichiSticks: 0, scores }),
      endedKyoku: createEndedKyokuStub({
        dealerOriginalSeat: OriginalSeat.North,
        round: 7,
        honba: 0,
        riichiSticks: 0,
      }),
      handEnd: ronHandEnd(OriginalSeat.West, OriginalSeat.North),
    });
    expect(progress.isMatchContinuing).toBe(false);
    expect(progress.match.roundIndex).toBe(8);
  });
});
