import { HandEndKind, type HandEndPayment } from '@paifu/game-protocol';
import {
  getNextOriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type HandEndSummary,
  type KyokuState,
  type MatchContext,
  type OriginalSeat,
} from '@paifu/riichi-core';
/** East 4 (`kyoku.round` 3). East is always played in full; no 30k cutoff during East. */
const TONPU_EAST_LAST_ROUND_INDEX = 3;

/** South 1–4 (`kyoku.round` 4–7), sudden-death extension when nobody has 30k after East 4. */
const TONPU_SOUTH_FIRST_ROUND_INDEX = 4;

/** Match must not deal West 1; non-renchan after South 4 ends the match at this index. */
const TONPU_WEST_FIRST_ROUND_INDEX = 8;

/** During South only: first seat to reach this score after a hand ends the match. */
const TONPU_SUDDEN_DEATH_SCORE = 30_000;
import { getMatchRiichiPotPayment } from './scoring/get-agari-hand-end-payments.js';
import { RIICHI_STICK_POINTS } from './riichi-stick.js';

export type TonpuDealParams = {
  readonly dealerOriginalSeat: OriginalSeat;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealSeed: string;
};

export type TonpuMatchProgressAfterHandEnd = {
  readonly match: MatchContext;
  readonly isMatchContinuing: boolean;
  readonly dealParams: TonpuDealParams | null;
  readonly matchEndPayments: readonly HandEndPayment[];
};

function getMatchRiichiSticksAfterHandEnd(handEnd: HandEndSummary, endedKyoku: KyokuState): number {
  if (handEnd.kind === HandEndKind.Tsumo || handEnd.kind === HandEndKind.Ron) {
    return 0;
  }
  return endedKyoku.riichiSticks;
}

export function getFirstPlaceOriginalSeatForMatchEnd(
  scores: ReadonlyMap<OriginalSeat, number>,
): OriginalSeat {
  let leaderOriginalSeat = ORIGINAL_SEATS_COMPASS_ORDER[0]!;
  let leaderScore = scores.get(leaderOriginalSeat) ?? Number.NEGATIVE_INFINITY;
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const score = scores.get(originalSeat);
    if (score === undefined) {
      continue;
    }
    if (score > leaderScore) {
      leaderOriginalSeat = originalSeat;
      leaderScore = score;
    }
  }
  return leaderOriginalSeat;
}

function applyRiichiPotToFirstPlace(
  scores: ReadonlyMap<OriginalSeat, number>,
  riichiSticks: number,
): ReadonlyMap<OriginalSeat, number> {
  if (riichiSticks <= 0) {
    return scores;
  }
  const nextScores = new Map(scores);
  const firstPlace = getFirstPlaceOriginalSeatForMatchEnd(scores);
  const payout = riichiSticks * RIICHI_STICK_POINTS;
  nextScores.set(firstPlace, (nextScores.get(firstPlace) ?? 0) + payout);
  return nextScores;
}

function isSuddenDeathScoreReached(scores: ReadonlyMap<OriginalSeat, number>): boolean {
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const score = scores.get(originalSeat);
    if (score !== undefined && score >= TONPU_SUDDEN_DEATH_SCORE) {
      return true;
    }
  }
  return false;
}

function createMatchEndProgress(options: {
  readonly match: MatchContext;
  readonly scores: ReadonlyMap<OriginalSeat, number>;
  readonly roundIndex: number;
  readonly honba: number;
  readonly riichiSticksAfterHand: number;
}): TonpuMatchProgressAfterHandEnd {
  const scoresWithPot = applyRiichiPotToFirstPlace(options.scores, options.riichiSticksAfterHand);
  const firstPlace = getFirstPlaceOriginalSeatForMatchEnd(options.scores);
  const potPayment = getMatchRiichiPotPayment({
    recipient: firstPlace,
    riichiSticks: options.riichiSticksAfterHand,
  });
  return {
    isMatchContinuing: false,
    dealParams: null,
    matchEndPayments: potPayment === null ? [] : [potPayment],
    match: {
      ...options.match,
      scores: scoresWithPot,
      roundIndex: options.roundIndex,
      honba: options.honba,
      riichiSticks: 0,
    },
  };
}

type MultiKyokuEarlyEndContext = {
  readonly isRenchan: boolean;
  readonly justEndedRoundIndex: number;
  readonly scores: ReadonlyMap<OriginalSeat, number>;
};

function isTonpuEarlyMatchEnd(context: MultiKyokuEarlyEndContext): boolean {
  if (
    context.justEndedRoundIndex >= TONPU_SOUTH_FIRST_ROUND_INDEX &&
    isSuddenDeathScoreReached(context.scores)
  ) {
    return true;
  }
  if (
    !context.isRenchan &&
    context.justEndedRoundIndex === TONPU_EAST_LAST_ROUND_INDEX &&
    isSuddenDeathScoreReached(context.scores)
  ) {
    return true;
  }
  return false;
}

function getMultiKyokuMatchProgressAfterHandEnd(options: {
  readonly matchBeforeScores: ReadonlyMap<OriginalSeat, number>;
  readonly match: MatchContext;
  readonly endedKyoku: KyokuState;
  readonly handEnd: HandEndSummary;
  readonly isRenchanAfterHandEnd: (
    handEnd: HandEndSummary,
    dealerOriginalSeat: OriginalSeat,
  ) => boolean;
  readonly isEarlyMatchEndAfterHand: (context: MultiKyokuEarlyEndContext) => boolean;
}): TonpuMatchProgressAfterHandEnd {
  const dealerOriginalSeat = options.endedKyoku.dealerOriginalSeat;
  const riichiSticksAfterHand = getMatchRiichiSticksAfterHandEnd(
    options.handEnd,
    options.endedKyoku,
  );
  const justEndedRoundIndex = options.endedKyoku.round;
  const isRenchan = options.isRenchanAfterHandEnd(options.handEnd, dealerOriginalSeat);

  let roundIndex = options.match.roundIndex;
  let honba = options.match.honba;
  let nextDealer = dealerOriginalSeat;

  if (isRenchan) {
    honba += 1;
  } else {
    honba = 0;
    roundIndex += 1;
    nextDealer = getNextOriginalSeat(dealerOriginalSeat);
  }

  const scores = options.matchBeforeScores;
  const endMatch = (endRoundIndex: number, endHonba: number) =>
    createMatchEndProgress({
      match: options.match,
      scores,
      roundIndex: endRoundIndex,
      honba: endHonba,
      riichiSticksAfterHand,
    });

  if (roundIndex >= TONPU_WEST_FIRST_ROUND_INDEX) {
    return endMatch(roundIndex, honba);
  }

  if (
    options.isEarlyMatchEndAfterHand({
      isRenchan,
      justEndedRoundIndex,
      scores,
    })
  ) {
    return endMatch(roundIndex, honba);
  }

  const dealSeed = `${options.match.seed}:kyoku:${roundIndex}:${honba}`;
  return {
    isMatchContinuing: true,
    matchEndPayments: [],
    dealParams: {
      dealerOriginalSeat: nextDealer,
      roundIndex,
      honba,
      riichiSticks: riichiSticksAfterHand,
      dealSeed,
    },
    match: {
      ...options.match,
      scores,
      roundIndex,
      honba,
      riichiSticks: riichiSticksAfterHand,
    },
  };
}

export function getTonpuMatchProgressAfterHandEnd(options: {
  readonly matchBeforeScores: ReadonlyMap<OriginalSeat, number>;
  readonly match: MatchContext;
  readonly endedKyoku: KyokuState;
  readonly handEnd: HandEndSummary;
  readonly isRenchanAfterHandEnd: (
    handEnd: HandEndSummary,
    dealerOriginalSeat: OriginalSeat,
  ) => boolean;
}): TonpuMatchProgressAfterHandEnd {
  return getMultiKyokuMatchProgressAfterHandEnd({
    ...options,
    isEarlyMatchEndAfterHand: isTonpuEarlyMatchEnd,
  });
}

export function getHanchanMatchProgressAfterHandEnd(options: {
  readonly matchBeforeScores: ReadonlyMap<OriginalSeat, number>;
  readonly match: MatchContext;
  readonly endedKyoku: KyokuState;
  readonly handEnd: HandEndSummary;
  readonly isRenchanAfterHandEnd: (
    handEnd: HandEndSummary,
    dealerOriginalSeat: OriginalSeat,
  ) => boolean;
}): TonpuMatchProgressAfterHandEnd {
  return getMultiKyokuMatchProgressAfterHandEnd({
    ...options,
    isEarlyMatchEndAfterHand: () => false,
  });
}
