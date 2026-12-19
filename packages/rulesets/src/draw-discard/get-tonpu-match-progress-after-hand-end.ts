import { HandEndKind } from '@paifu/game-protocol';
import {
  nextOriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type HandEndSummary,
  type KyokuState,
  type MatchRecord,
  type OriginalSeat,
} from '@paifu/riichi-core';

type MatchContext = MatchRecord['match'];
import {
  TONPU_EAST_EARLY_END_SCORE,
  TONPU_EAST_MAX_ROUND_INDEX,
} from './draw-discard-match-length.js';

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
};

function isTonpuRenchan(handEnd: HandEndSummary, dealerOriginalSeat: OriginalSeat): boolean {
  if (handEnd.kind === HandEndKind.Ryuukyoku) {
    return true;
  }
  return handEnd.winner === dealerOriginalSeat;
}

function getMatchRiichiSticksAfterHandEnd(handEnd: HandEndSummary, endedKyoku: KyokuState): number {
  if (handEnd.kind === HandEndKind.Tsumo || handEnd.kind === HandEndKind.Ron) {
    return 0;
  }
  return endedKyoku.riichiSticks;
}

function isTonpuEarlyMatchEnd(scores: ReadonlyMap<OriginalSeat, number>): boolean {
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const score = scores.get(originalSeat);
    if (score !== undefined && score >= TONPU_EAST_EARLY_END_SCORE) {
      return true;
    }
  }
  return false;
}

export function getTonpuMatchProgressAfterHandEnd(options: {
  readonly matchBeforeScores: ReadonlyMap<OriginalSeat, number>;
  readonly match: MatchContext;
  readonly endedKyoku: KyokuState;
  readonly handEnd: HandEndSummary;
}): TonpuMatchProgressAfterHandEnd {
  const dealerOriginalSeat = options.endedKyoku.dealerOriginalSeat;
  const riichiSticksAfterHand = getMatchRiichiSticksAfterHandEnd(
    options.handEnd,
    options.endedKyoku,
  );

  let roundIndex = options.match.roundIndex;
  let honba = options.match.honba;
  let nextDealer = dealerOriginalSeat;

  if (isTonpuRenchan(options.handEnd, dealerOriginalSeat)) {
    honba += 1;
  } else {
    honba = 0;
    roundIndex += 1;
    nextDealer = nextOriginalSeat(dealerOriginalSeat);
  }

  const scores = options.matchBeforeScores;
  if (isTonpuEarlyMatchEnd(scores)) {
    return {
      isMatchContinuing: false,
      dealParams: null,
      match: {
        ...options.match,
        scores,
        roundIndex,
        honba,
        riichiSticks: riichiSticksAfterHand,
      },
    };
  }

  if (
    !isTonpuRenchan(options.handEnd, dealerOriginalSeat) &&
    roundIndex > TONPU_EAST_MAX_ROUND_INDEX
  ) {
    return {
      isMatchContinuing: false,
      dealParams: null,
      match: {
        ...options.match,
        scores,
        roundIndex,
        honba,
        riichiSticks: riichiSticksAfterHand,
      },
    };
  }

  const dealSeed = `${options.match.seed}:kyoku:${roundIndex}:${honba}`;
  return {
    isMatchContinuing: true,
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
