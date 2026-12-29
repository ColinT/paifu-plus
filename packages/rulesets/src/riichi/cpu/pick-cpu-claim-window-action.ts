import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import type { KyokuState, MatchRuleset, OriginalSeat, TileGameAction } from '@paifu/riichi-core';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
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

export function pickCpuClaimWindowAction(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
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

  let bestCall: OpenCallAction | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const action of callActions) {
    const afterContext = getCpuOpenHandYakuContextAfterOpenCall(
      kyoku,
      originalSeat,
      action,
      ruleset,
    );
    if (
      !isCpuOpenCallWorthwhile(ruleset, kyoku, beforeContext, afterContext, observation, action)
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
    const score = afterValue * 1000 - afterShanten;
    if (score > bestScore) {
      bestScore = score;
      bestCall = action;
    }
  }

  if (bestCall !== null) {
    return bestCall;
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
