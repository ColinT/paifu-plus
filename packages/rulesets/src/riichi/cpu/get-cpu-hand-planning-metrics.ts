import type { KyokuState, MatchRuleset } from '@paifu/riichi-core';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import {
  getClosedHandShantenFromAgariCounts,
  getOpenHandShantenFromAgariCounts,
} from './get-shanten-from-agari-counts.js';
import { getUnseenCanonicalTileCountsForObservation } from './get-unseen-tile-counts.js';
import { getUkeireCountForThirteenTileCounts } from './get-ukeire-count.js';
import type { CpuOpenHandYakuContext } from './yaku-goal/cpu-open-hand-yaku-context.js';
import {
  getCpuClosedHandPlanningValue,
  getCpuOpenHandPlanningValue,
} from './yaku-goal/get-cpu-hand-planning-value.js';

export type CpuHandPlanningMetrics = {
  readonly closedShapeShanten: number;
  readonly openShapeShanten: number | null;
  readonly closedPlanningValue: number;
  readonly openPlanningValue: number | null;
};

export function getCpuHandPlanningMetrics(
  ruleset: MatchRuleset,
  kyoku: KyokuState,
  context: CpuOpenHandYakuContext,
  observation: CpuSeatObservation,
): CpuHandPlanningMetrics {
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const counts = getAgariTileCountsForHandTileIds(context.concealedTileIds, ruleset);
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);

  const closedShapeShanten = getClosedHandShantenFromAgariCounts(
    counts,
    isChiitoitsuEnabled,
    ruleset,
  );
  const closedUkeire = getUkeireCountForThirteenTileCounts(
    counts,
    0,
    isChiitoitsuEnabled,
    ruleset,
    unseen,
  );
  const closedPlanningValue = getCpuClosedHandPlanningValue(
    ruleset,
    context,
    closedShapeShanten,
    closedUkeire,
  );

  const openMeldCount = context.melds.length;
  if (openMeldCount < 1) {
    return {
      closedShapeShanten,
      openShapeShanten: null,
      closedPlanningValue,
      openPlanningValue: null,
    };
  }

  const openShapeShanten = getOpenHandShantenFromAgariCounts(counts, openMeldCount, ruleset);
  const openUkeire = getUkeireCountForThirteenTileCounts(
    counts,
    openMeldCount,
    false,
    ruleset,
    unseen,
  );
  const openPlanningValue = getCpuOpenHandPlanningValue(
    ruleset,
    context,
    openShapeShanten,
    openUkeire,
  );

  return {
    closedShapeShanten,
    openShapeShanten,
    closedPlanningValue,
    openPlanningValue,
  };
}
