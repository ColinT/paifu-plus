import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
  MatchRuleset,
} from '@paifu/riichi-core';
import {
  getHanchanMatchProgressAfterHandEnd,
  getTonpuMatchProgressAfterHandEnd,
  type TonpuMatchProgressAfterHandEnd,
} from './get-tonpu-match-progress-after-hand-end.js';

function getEndKyokuMatchContinuationFromMatchProgress(
  progress: TonpuMatchProgressAfterHandEnd,
): EndKyokuMatchContinuation {
  return {
    isMatchContinuing: progress.isMatchContinuing,
    match: progress.match,
    nextDealParams: progress.dealParams,
    matchEndPayments: progress.matchEndPayments,
  };
}

export function getEndKyokuMatchContinuationForTonpu(
  ruleset: MatchRuleset,
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return getEndKyokuMatchContinuationFromMatchProgress(
    getTonpuMatchProgressAfterHandEnd({
      ...context,
      isRenchanAfterHandEnd: ruleset.isRenchanAfterHandEnd.bind(ruleset),
    }),
  );
}

export function getEndKyokuMatchContinuationForHanchan(
  ruleset: MatchRuleset,
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return getEndKyokuMatchContinuationFromMatchProgress(
    getHanchanMatchProgressAfterHandEnd({
      ...context,
      isRenchanAfterHandEnd: ruleset.isRenchanAfterHandEnd.bind(ruleset),
    }),
  );
}
