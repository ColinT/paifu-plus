import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import type {
  CpuDecisionProfile,
  KyokuState,
  MatchRuleset,
  OriginalSeat,
  TileGameAction,
} from '@paifu/riichi-core';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import { pickWeightedCpuCandidate } from './pick-weighted-cpu-candidate.js';
import { createCpuOpenHandYakuContextFromKyoku } from './yaku-goal/create-cpu-open-hand-yaku-context-from-kyoku.js';
import { getCpuOpenHandYakuContextAfterOpenCall } from './yaku-goal/get-cpu-open-hand-yaku-context-after-open-call.js';
import {
  getCpuOpenCallAfterPlanningValue,
  isCpuOpenCallWorthwhile,
} from './yaku-goal/is-cpu-open-call-worthwhile.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import { getOpenHandShantenFromAgariCounts } from './get-shanten-from-agari-counts.js';
import { pickCpuDaiminkanActionIfWorthwhile } from './pick-cpu-kan-action.js';

type OpenCallAction =
  | Extract<TileGameAction, { kind: GameActionKind.Pon }>
  | Extract<TileGameAction, { kind: GameActionKind.Chi }>
  | Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>;

type WorthwhileOpenCallCandidate = {
  readonly action: OpenCallAction;
  readonly rankScore: number;
};

export function pickCpuClaimWindowAction(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
  profile: CpuDecisionProfile,
): TileGameAction {
  const ronAction = legalActions.find((action) => action.kind === GameActionKind.Ron);
  if (ronAction !== undefined) {
    return ronAction;
  }

  const passAction = legalActions.find((action) => action.kind === GameActionKind.Pass);
  const beforeContext = createCpuOpenHandYakuContextFromKyoku(kyoku, originalSeat);

  if (kyoku.phase === KyokuTurnPhase.ClaimWindow) {
    const daiminkan = pickCpuDaiminkanActionIfWorthwhile(
      kyoku,
      originalSeat,
      legalActions,
      ruleset,
      observation,
      profile,
    );
    if (daiminkan !== null) {
      return daiminkan;
    }
  }

  const callActions = legalActions.filter(
    (action): action is OpenCallAction =>
      action.kind === GameActionKind.Pon ||
      action.kind === GameActionKind.Chi ||
      action.kind === GameActionKind.Daiminkan,
  );

  const worthwhileCalls: WorthwhileOpenCallCandidate[] = [];
  for (const action of callActions) {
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
    worthwhileCalls.push({ action, rankScore: afterValue * 1000 - afterShanten });
  }

  if (worthwhileCalls.length > 0) {
    const bestRankScore = Math.max(...worthwhileCalls.map((candidate) => candidate.rankScore));
    const eligibleCalls = worthwhileCalls.filter(
      (candidate) => candidate.rankScore >= bestRankScore - profile.decisionRandomnessWeight,
    );
    return pickWeightedCpuCandidate(eligibleCalls, (candidate) => candidate.rankScore).action;
  }

  if (passAction !== undefined) {
    return passAction;
  }

  const fallbackPass = legalActions.find((action) => action.kind === GameActionKind.Pass);
  if (fallbackPass !== undefined) {
    return fallbackPass;
  }
  throw new Error('pickCpuClaimWindowAction could not choose pass or call');
}
