import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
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
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return getEndKyokuMatchContinuationFromMatchProgress(getTonpuMatchProgressAfterHandEnd(context));
}

export function getEndKyokuMatchContinuationForHanchan(
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return getEndKyokuMatchContinuationFromMatchProgress(
    getHanchanMatchProgressAfterHandEnd(context),
  );
}
