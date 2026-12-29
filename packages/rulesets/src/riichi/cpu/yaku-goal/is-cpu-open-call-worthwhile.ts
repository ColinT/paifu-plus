import { GameActionKind } from '@paifu/game-protocol';
import type { KyokuState, MatchRuleset, OriginalSeat, TileGameAction } from '@paifu/riichi-core';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../../agari/agari-tile-counts.js';
import type { CpuDecisionProfile } from '@paifu/riichi-core';
import type { CpuSeatObservation } from '../cpu-seat-observation.js';
import {
  getClosedHandShantenFromAgariCounts,
  getOpenHandShantenFromAgariCounts,
} from '../get-shanten-from-agari-counts.js';
import { getUnseenCanonicalTileCountsForObservation } from '../get-unseen-tile-counts.js';
import { getUkeireCountForThirteenTileCounts } from '../get-ukeire-count.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import { getCpuAchievableOpenYakuGoals } from './get-cpu-achievable-yaku-goals.js';
import {
  getCpuClosedHandPlanningValue,
  getCpuOpenHandPlanningValue,
} from './get-cpu-hand-planning-value.js';
import { isCpuYakuhaiLockInFromOpenCall } from './is-cpu-yakuhai-lock-in-from-open-call.js';

type OpenCallAction =
  | Extract<TileGameAction, { kind: GameActionKind.Pon }>
  | Extract<TileGameAction, { kind: GameActionKind.Chi }>
  | Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>;

function getOpenShapeAndValue(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
  kyoku: KyokuState,
  observation: CpuSeatObservation,
): { readonly openShapeShanten: number; readonly openValue: number } {
  const openMeldCount = context.melds.length;
  const counts = getAgariTileCountsForHandTileIds(context.concealedTileIds, ruleset);
  const openShapeShanten = getOpenHandShantenFromAgariCounts(counts, openMeldCount, ruleset);
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  const ukeire = getUkeireCountForThirteenTileCounts(counts, openMeldCount, false, ruleset, unseen);
  const openValue = getCpuOpenHandPlanningValue(ruleset, context, openShapeShanten, ukeire);
  return { openShapeShanten, openValue };
}

function getMenzenShapeAndValue(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
  kyoku: KyokuState,
  observation: CpuSeatObservation,
): { readonly closedShapeShanten: number; readonly closedPlanningValue: number } {
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const counts = getAgariTileCountsForHandTileIds(context.concealedTileIds, ruleset);
  const closedShapeShanten = getClosedHandShantenFromAgariCounts(
    counts,
    isChiitoitsuEnabled,
    ruleset,
  );
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  const ukeire = getUkeireCountForThirteenTileCounts(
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
    ukeire,
  );
  return { closedShapeShanten, closedPlanningValue };
}

export function getCpuOpenCallAfterPlanningValue(
  ruleset: MatchRuleset,
  afterContext: CpuOpenHandYakuContext,
  kyoku: KyokuState,
  observation: CpuSeatObservation,
): number {
  return getOpenShapeAndValue(ruleset, afterContext, kyoku, observation).openValue;
}

export function isCpuOpenCallWorthwhile(
  ruleset: MatchRuleset,
  profile: CpuDecisionProfile,
  kyoku: KyokuState,
  beforeContext: CpuOpenHandYakuContext,
  afterContext: CpuOpenHandYakuContext,
  observation: CpuSeatObservation,
  action: OpenCallAction,
): boolean {
  const openGoals = getCpuAchievableOpenYakuGoals(ruleset, afterContext);
  if (openGoals.length === 0) {
    return false;
  }

  const after = getOpenShapeAndValue(ruleset, afterContext, kyoku, observation);
  const isYakuhaiLockIn = isCpuYakuhaiLockInFromOpenCall(
    ruleset,
    beforeContext,
    afterContext,
    action,
  );

  const shapeTolerance = profile.openCallOpenShapeTolerance;

  if (beforeContext.isMenzen) {
    const valueMargin = profile.closedToOpenPlanningValueMargin;
    const before = getMenzenShapeAndValue(ruleset, beforeContext, kyoku, observation);
    if (isYakuhaiLockIn) {
      return after.openShapeShanten <= before.closedShapeShanten + shapeTolerance;
    }
    if (after.openValue < before.closedPlanningValue + valueMargin) {
      return false;
    }
    if (after.openShapeShanten > before.closedShapeShanten + shapeTolerance) {
      return false;
    }
    return true;
  }

  const beforeOpenMeldCount = beforeContext.melds.length;
  const beforeCounts = getAgariTileCountsForHandTileIds(beforeContext.concealedTileIds, ruleset);
  const beforeOpenShapeShanten = getOpenHandShantenFromAgariCounts(
    beforeCounts,
    beforeOpenMeldCount,
    ruleset,
  );
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  const beforeUkeire = getUkeireCountForThirteenTileCounts(
    beforeCounts,
    beforeOpenMeldCount,
    false,
    ruleset,
    unseen,
  );
  const beforeOpenValue = getCpuOpenHandPlanningValue(
    ruleset,
    beforeContext,
    beforeOpenShapeShanten,
    beforeUkeire,
  );

  if (isYakuhaiLockIn) {
    return after.openShapeShanten <= beforeOpenShapeShanten + shapeTolerance;
  }
  if (after.openValue <= beforeOpenValue) {
    return false;
  }
  if (after.openShapeShanten > beforeOpenShapeShanten + shapeTolerance) {
    return false;
  }
  return true;
}
