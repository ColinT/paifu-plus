import { ORIGINAL_SEATS_COMPASS_ORDER, type OriginalSeat } from '@paifu/riichi-core';

/** Ladder tie-break: higher score wins; ties broken by compass order East → North. */
export function ladderRankingOrder(
  scores: ReadonlyMap<OriginalSeat, number>,
): readonly OriginalSeat[] {
  return [...ORIGINAL_SEATS_COMPASS_ORDER].sort((left, right) => {
    const scoreDelta = (scores.get(right) ?? 0) - (scores.get(left) ?? 0);
    if (scoreDelta !== 0) return scoreDelta;
    return ORIGINAL_SEATS_COMPASS_ORDER.indexOf(left) - ORIGINAL_SEATS_COMPASS_ORDER.indexOf(right);
  });
}
