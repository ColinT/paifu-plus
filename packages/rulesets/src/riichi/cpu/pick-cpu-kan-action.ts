import { GameActionKind } from '@paifu/game-protocol';
import type {
  CpuDecisionProfile,
  KyokuState,
  MatchRuleset,
  OriginalSeat,
  TileGameAction,
  TileId,
} from '@paifu/riichi-core';
import { pickWeightedCpuCandidate } from './pick-weighted-cpu-candidate.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import {
  getClosedHandShantenFromAgariCounts,
  getOpenHandShantenFromAgariCounts,
} from './get-shanten-from-agari-counts.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import { getUnseenCanonicalTileCountsForObservation } from './get-unseen-tile-counts.js';
import { getUkeireCountForThirteenTileCounts } from './get-ukeire-count.js';
import { createCpuOpenHandYakuContextFromKyoku } from './yaku-goal/create-cpu-open-hand-yaku-context-from-kyoku.js';
import { getCpuOpenHandYakuContextAfterOpenCall } from './yaku-goal/get-cpu-open-hand-yaku-context-after-open-call.js';
import {
  getCpuOpenCallAfterPlanningValue,
  isCpuOpenCallWorthwhile,
} from './yaku-goal/is-cpu-open-call-worthwhile.js';

type SelfKanAction =
  | Extract<TileGameAction, { kind: GameActionKind.Ankan }>
  | Extract<TileGameAction, { kind: GameActionKind.Kakan }>;

function getSelfKanShantenDelta(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  action: SelfKanAction,
  ruleset: MatchRuleset,
): number {
  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const meldCount = player.melds.length;
  const beforeCounts = getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset);
  const before =
    meldCount === 0
      ? getClosedHandShantenFromAgariCounts(beforeCounts, isChiitoitsuEnabled, ruleset)
      : getOpenHandShantenFromAgariCounts(beforeCounts, meldCount, ruleset);

  let nextConcealed = [...player.concealedTileIds];
  let nextMeldCount = player.melds.length;
  if (action.kind === GameActionKind.Ankan) {
    for (const tileId of action.tileIds) {
      const index = nextConcealed.indexOf(tileId);
      if (index >= 0) {
        nextConcealed.splice(index, 1);
      }
    }
    nextMeldCount += 1;
  } else {
    const index = nextConcealed.indexOf(action.tileId);
    if (index >= 0) {
      nextConcealed.splice(index, 1);
    }
    nextMeldCount += 0;
  }

  const afterCounts = getAgariTileCountsForHandTileIds(nextConcealed, ruleset);
  const after =
    nextMeldCount === 0
      ? getClosedHandShantenFromAgariCounts(afterCounts, isChiitoitsuEnabled, ruleset)
      : getOpenHandShantenFromAgariCounts(afterCounts, nextMeldCount, ruleset);
  return after - before;
}

export function pickCpuSelfKanActionIfWorthwhile(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
): SelfKanAction | null {
  const kanActions = legalActions.filter(
    (action): action is SelfKanAction =>
      action.kind === GameActionKind.Ankan || action.kind === GameActionKind.Kakan,
  );
  if (kanActions.length === 0) {
    return null;
  }

  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  const baseCounts = getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset);
  const baseUkeire = getUkeireCountForThirteenTileCounts(
    baseCounts,
    player.melds.length,
    isChiitoitsuEnabled,
    ruleset,
    unseen,
  );

  let best: SelfKanAction | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const action of kanActions) {
    const delta = getSelfKanShantenDelta(kyoku, originalSeat, action, ruleset);
    if (action.kind === GameActionKind.Kakan && delta > 0) {
      continue;
    }
    if (delta > 0) {
      continue;
    }
    const score = (delta === 0 ? 1 : 2) + (action.kind === GameActionKind.Ankan ? 0.1 : 0);
    if (delta === 0 && baseUkeire <= 2 && action.kind === GameActionKind.Kakan) {
      continue;
    }
    if (score > bestScore) {
      bestScore = score;
      best = action;
    }
  }
  return best;
}

export function pickCpuDaiminkanActionIfWorthwhile(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
  profile: CpuDecisionProfile,
): Extract<TileGameAction, { kind: GameActionKind.Daiminkan }> | null {
  const daiminkanActions = legalActions.filter(
    (action): action is Extract<TileGameAction, { kind: GameActionKind.Daiminkan }> =>
      action.kind === GameActionKind.Daiminkan,
  );
  if (daiminkanActions.length === 0) {
    return null;
  }
  const beforeContext = createCpuOpenHandYakuContextFromKyoku(kyoku, originalSeat);

  type DaiminkanCandidate = {
    readonly action: Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>;
    readonly rankScore: number;
  };
  const worthwhileDaiminkan: DaiminkanCandidate[] = [];
  for (const action of daiminkanActions) {
    const afterContext = getCpuOpenHandYakuContextAfterOpenCall(
      kyoku,
      originalSeat,
      action,
      ruleset,
    );
    if (
      !isCpuOpenCallWorthwhile(
        ruleset,
        profile,
        kyoku,
        beforeContext,
        afterContext,
        observation,
        action,
      )
    ) {
      continue;
    }
    const afterValue = getCpuOpenCallAfterPlanningValue(ruleset, afterContext, kyoku, observation);
    const afterCounts = getAgariTileCountsForHandTileIds(afterContext.concealedTileIds, ruleset);
    const afterShanten = getOpenHandShantenFromAgariCounts(
      afterCounts,
      afterContext.melds.length,
      ruleset,
    );
    worthwhileDaiminkan.push({ action, rankScore: afterValue * 1000 - afterShanten });
  }
  if (worthwhileDaiminkan.length === 0) {
    return null;
  }
  const bestRankScore = Math.max(...worthwhileDaiminkan.map((candidate) => candidate.rankScore));
  const eligible = worthwhileDaiminkan.filter(
    (candidate) => candidate.rankScore >= bestRankScore - profile.decisionRandomnessWeight,
  );
  return pickWeightedCpuCandidate(eligible, (candidate) => candidate.rankScore).action;
}
