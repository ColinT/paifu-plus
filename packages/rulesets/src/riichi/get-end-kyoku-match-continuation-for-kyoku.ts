import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
  MatchRuleset,
} from '@paifu/riichi-core';

/** Match ends after one kyoku (no further deals). */
export function getEndKyokuMatchContinuationForKyoku(
  _ruleset: MatchRuleset,
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return {
    isMatchContinuing: false,
    match: context.match,
    nextDealParams: null,
    matchEndPayments: [],
  };
}
