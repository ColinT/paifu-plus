import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
} from '@paifu/riichi-core';

/** Match ends after one kyoku (no further deals). */
export function getEndKyokuMatchContinuationForKyoku(
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return {
    isMatchContinuing: false,
    match: context.match,
    nextDealParams: null,
    matchEndPayments: [],
  };
}
