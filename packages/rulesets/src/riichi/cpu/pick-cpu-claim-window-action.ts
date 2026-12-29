import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import type { KyokuState, MatchRuleset, OriginalSeat, TileGameAction } from '@paifu/riichi-core';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import { getShantenFromAgariCounts } from './get-shanten-from-agari-counts.js';
import { getConcealedTileIdsAfterOpenCall } from './get-concealed-tile-ids-after-open-call.js';
import { pickCpuDaiminkanActionIfWorthwhile } from './pick-cpu-kan-action.js';

type OpenCallAction =
  | Extract<TileGameAction, { kind: GameActionKind.Pon }>
  | Extract<TileGameAction, { kind: GameActionKind.Chi }>
  | Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>;

function getOpenCallShantenAfterAction(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  action: OpenCallAction,
  ruleset: MatchRuleset,
): number {
  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const nextConcealed = getConcealedTileIdsAfterOpenCall(player.concealedTileIds, action);
  const meldDelta = action.kind === GameActionKind.Daiminkan ? 1 : 1;
  return getShantenFromAgariCounts(
    getAgariTileCountsForHandTileIds(nextConcealed, ruleset),
    player.melds.length + meldDelta,
    isChiitoitsuEnabled,
    ruleset,
  );
}

export function pickCpuClaimWindowAction(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
): TileGameAction {
  const ronAction = legalActions.find((action) => action.kind === GameActionKind.Ron);
  if (ronAction !== undefined) {
    return ronAction;
  }

  const passAction = legalActions.find((action) => action.kind === GameActionKind.Pass);
  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const beforeShanten = getShantenFromAgariCounts(
    getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset),
    player.melds.length,
    isChiitoitsuEnabled,
    ruleset,
  );

  if (kyoku.phase === KyokuTurnPhase.ClaimWindow) {
    const daiminkan = pickCpuDaiminkanActionIfWorthwhile(
      kyoku,
      originalSeat,
      legalActions,
      ruleset,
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
  let bestShanten = beforeShanten;
  for (const action of callActions) {
    const afterShanten = getOpenCallShantenAfterAction(kyoku, originalSeat, action, ruleset);
    if (afterShanten < bestShanten) {
      bestShanten = afterShanten;
      bestCall = action;
    }
  }

  if (bestCall !== null) {
    return bestCall;
  }

  if (passAction !== undefined) {
    return passAction;
  }
  return legalActions[0]!;
}
