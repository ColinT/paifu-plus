import type {
  EndKyokuMatchContinuation,
  EndKyokuMatchContinuationContext,
} from '@paifu/riichi-core';
import {
  getHanchanYonmaMatchProgressAfterHandEnd,
  getTonpuMatchProgressAfterHandEnd,
  type TonpuMatchProgressAfterHandEnd,
} from './get-tonpu-match-progress-after-hand-end.js';

function getEndKyokuMatchContinuationFromTonpuProgress(
  progress: TonpuMatchProgressAfterHandEnd,
): EndKyokuMatchContinuation {
  return {
    isMatchContinuing: progress.isMatchContinuing,
    match: progress.match,
    nextDealParams: progress.dealParams,
    matchEndPayments: progress.matchEndPayments,
  };
}

export function getEndKyokuMatchContinuationForTonpuEast(
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return getEndKyokuMatchContinuationFromTonpuProgress(getTonpuMatchProgressAfterHandEnd(context));
}

export function getEndKyokuMatchContinuationForHanchanYonma(
  context: EndKyokuMatchContinuationContext,
): EndKyokuMatchContinuation {
  return getEndKyokuMatchContinuationFromTonpuProgress(
    getHanchanYonmaMatchProgressAfterHandEnd(context),
  );
}
