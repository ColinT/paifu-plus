import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
} from '@paifu/riichi-core';

export function getEndKyokuMatchContinuationForSingleKyoku(
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return {
    isMatchContinuing: false,
    match: context.match,
    nextDealParams: null,
    matchEndPayments: [],
  };
}
