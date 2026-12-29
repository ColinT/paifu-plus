import { GameActionKind } from '@paifu/game-protocol';
import type {
  CpuDecisionProfile,
  KyokuState,
  MatchRuleset,
  OriginalSeat,
  TileGameAction,
} from '@paifu/riichi-core';
import { pickWeightedCpuCandidate } from './pick-weighted-cpu-candidate.js';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import { removeTileFromAgariCounts } from '../agari/is-agari-shape-from-counts.js';
import { CpuPushFoldMode } from './cpu-push-fold-mode.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import { getUnseenCanonicalTileCountsForObservation } from './get-unseen-tile-counts.js';
import { getShantenFromAgariCounts } from './get-shanten-from-agari-counts.js';
import { getUkeireCountForThirteenTileCounts } from './get-ukeire-count.js';
import { getDangerWeightForDiscardTile } from './get-gyakuten-ron-value-estimate.js';
import { getTablePressureLevel } from './get-opponent-threat.js';

type DiscardCandidateScore = {
  readonly action: Extract<TileGameAction, { kind: GameActionKind.Discard }>;
  readonly shanten: number;
  readonly ukeire: number;
  readonly objective: number;
};

function getBetaFromPressure(pressure: number): number {
  if (pressure <= 0) {
    return 0;
  }
  return 0.001 + pressure / 20_000;
}

export function pickCpuDiscardAction(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  observation: CpuSeatObservation,
  pushFoldMode: CpuPushFoldMode,
  profile: CpuDecisionProfile,
): Extract<TileGameAction, { kind: GameActionKind.Discard }> {
  const discardActions = legalActions.filter(
    (action): action is Extract<TileGameAction, { kind: GameActionKind.Discard }> =>
      action.kind === GameActionKind.Discard,
  );
  if (discardActions.length === 0) {
    throw new Error('pickCpuDiscardAction requires a legal discard');
  }

  const player = kyoku.players[originalSeat];
  const selfHandTileIds =
    player.lastDrawnTile !== null
      ? [...player.concealedTileIds, player.lastDrawnTile]
      : player.concealedTileIds;
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const meldCount = player.melds.length;
  const unseenByCanonicalTileId = getUnseenCanonicalTileCountsForObservation(observation, ruleset);
  const pressure = getTablePressureLevel(observation, ruleset);
  const beta = getBetaFromPressure(pressure);

  const scoredCandidates: DiscardCandidateScore[] = [];
  for (const action of discardActions) {
    const counts = getAgariTileCountsForHandTileIds(selfHandTileIds, ruleset);
    removeTileFromAgariCounts(counts, action.tileId, ruleset);
    const shanten = getShantenFromAgariCounts(counts, meldCount, isChiitoitsuEnabled, ruleset);
    const ukeire = getUkeireCountForThirteenTileCounts(
      counts,
      meldCount,
      isChiitoitsuEnabled,
      ruleset,
      unseenByCanonicalTileId,
    );
    const efficiencyScore = (8 - shanten) * 10_000 + ukeire;
    const gyakuten = getDangerWeightForDiscardTile(observation, action.tileId, ruleset);
    let objective: number;
    if (pushFoldMode === CpuPushFoldMode.Fold) {
      objective = -gyakuten * 100 + efficiencyScore;
    } else {
      objective = efficiencyScore - beta * gyakuten;
    }
    scoredCandidates.push({ action, shanten, ukeire, objective });
  }

  const bestObjective = Math.max(...scoredCandidates.map((candidate) => candidate.objective));
  const eligibleCandidates = scoredCandidates.filter(
    (candidate) => candidate.objective >= bestObjective - profile.decisionRandomnessWeight,
  );
  return pickWeightedCpuCandidate(eligibleCandidates, (candidate) => candidate.objective).action;
}
