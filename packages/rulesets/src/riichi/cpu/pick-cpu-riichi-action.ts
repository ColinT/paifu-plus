import { GameActionKind } from '@paifu/game-protocol';
import {
  getLiveWallTileCount,
  originalSeatOrdinal,
  type CpuDecisionProfile,
  type KyokuState,
  type MatchRuleset,
  type OriginalSeat,
  type TileGameAction,
} from '@paifu/riichi-core';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import { removeTileFromAgariCounts } from '../agari/is-agari-shape-from-counts.js';
import { getTenpaiWaitCanonicalTileIds } from '../get-tenpai-wait-canonical-tile-ids.js';
import { getBestWinningAgariOutcome } from '../scoring/get-best-winning-agari-outcome.js';
import { CpuPushFoldMode } from './cpu-push-fold-mode.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import { getUnseenCanonicalTileCountsForObservation } from './get-unseen-tile-counts.js';
import { pickCpuDiscardAction } from './pick-cpu-discard-action.js';

const RIICHI_STICK_COST = 1_000;
const RIICHI_EV_MARGIN = 500;

function getDamatenDiscardObjectiveEstimate(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
  pushFoldMode: CpuPushFoldMode,
  profile: CpuDecisionProfile,
): number {
  const discard = pickCpuDiscardAction(
    kyoku,
    originalSeat,
    legalActions,
    ruleset,
    observation,
    pushFoldMode,
    profile,
  );
  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const counts = getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset);
  removeTileFromAgariCounts(counts, discard.tileId, ruleset);
  const waits = getTenpaiWaitCanonicalTileIds(
    counts,
    player.melds.length,
    isChiitoitsuEnabled,
    ruleset,
  );
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  let waitWeight = 0;
  for (const wait of waits) {
    waitWeight += unseen.get(wait) ?? 0;
  }
  return waitWeight;
}

function getRiichiEvEstimate(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  riichiAction: Extract<TileGameAction, { kind: GameActionKind.Riichi }>,
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
): number {
  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const counts = getAgariTileCountsForHandTileIds(player.concealedTileIds, ruleset);
  removeTileFromAgariCounts(counts, riichiAction.tileId, ruleset);
  const waits = getTenpaiWaitCanonicalTileIds(
    counts,
    player.melds.length,
    isChiitoitsuEnabled,
    ruleset,
  );
  const unseen = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  let expectedGain = 0;
  const liveWall = getLiveWallTileCount(kyoku.wall, kyoku.deadWallTileIds.length);
  for (const waitTileId of waits) {
    const copies = unseen.get(waitTileId) ?? 0;
    if (copies <= 0) {
      continue;
    }
    const outcome = getBestWinningAgariOutcome(
      ruleset,
      kyoku,
      originalSeat,
      { isTsumo: true, winningTileId: waitTileId },
      null,
    );
    const ordinal = originalSeatOrdinal(originalSeat);
    const winnerGain = outcome.scoreDeltas[ordinal] ?? 0;
    expectedGain += copies * Math.max(0, winnerGain);
  }
  if (liveWall <= 0) {
    return -RIICHI_STICK_COST;
  }
  return expectedGain / liveWall - RIICHI_STICK_COST;
}

/** Returns riichi action when worthwhile; otherwise `null` (caller picks plain discard). */
export function pickCpuRiichiActionIfWorthwhile(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
  pushFoldMode: CpuPushFoldMode,
  profile: CpuDecisionProfile,
): Extract<TileGameAction, { kind: GameActionKind.Riichi }> | null {
  if (pushFoldMode === CpuPushFoldMode.Fold) {
    return null;
  }
  const riichiActions = legalActions.filter(
    (action): action is Extract<TileGameAction, { kind: GameActionKind.Riichi }> =>
      action.kind === GameActionKind.Riichi,
  );
  if (riichiActions.length === 0) {
    return null;
  }

  const damatenScore = getDamatenDiscardObjectiveEstimate(
    kyoku,
    originalSeat,
    legalActions,
    ruleset,
    observation,
    pushFoldMode,
    profile,
  );

  let bestRiichi: Extract<TileGameAction, { kind: GameActionKind.Riichi }> | null = null;
  let bestRiichiEv = Number.NEGATIVE_INFINITY;
  for (const action of riichiActions) {
    const ev = getRiichiEvEstimate(kyoku, originalSeat, action, ruleset, observation);
    if (ev > bestRiichiEv) {
      bestRiichiEv = ev;
      bestRiichi = action;
    }
  }

  if (bestRiichi === null) {
    return null;
  }
  if (bestRiichiEv >= damatenScore + RIICHI_EV_MARGIN) {
    return bestRiichi;
  }
  return null;
}
