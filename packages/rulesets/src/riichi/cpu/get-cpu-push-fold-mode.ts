import type { KyokuState, MatchRuleset, OriginalSeat } from '@paifu/riichi-core';
import { isChiitoitsuAgariEnabledForChiitoitsuMode } from '../agari/is-chiitoitsu-agari-enabled-for-chiitoitsu-mode.js';
import { getAgariTileCountsForHandTileIds } from '../agari/agari-tile-counts.js';
import { CpuPushFoldMode } from './cpu-push-fold-mode.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import { getShantenFromAgariCounts } from './get-shanten-from-agari-counts.js';
import { getTablePressureLevel } from './get-opponent-threat.js';
import { CpuOpponentThreatLevel } from './cpu-opponent-threat-level.js';
import { getOpponentThreatLevel } from './get-opponent-threat.js';

const FOLD_PRESSURE_THRESHOLD = 40;

export function getCpuPushFoldMode(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  observation: CpuSeatObservation,
  ruleset: MatchRuleset,
): CpuPushFoldMode {
  const player = kyoku.players[originalSeat];
  const isChiitoitsuEnabled = isChiitoitsuAgariEnabledForChiitoitsuMode(kyoku.chiitoitsuMode);
  const handTileIds =
    player.lastDrawnTile !== null
      ? [...player.concealedTileIds, player.lastDrawnTile]
      : player.concealedTileIds;
  const shanten = getShantenFromAgariCounts(
    getAgariTileCountsForHandTileIds(handTileIds, ruleset),
    player.melds.length,
    isChiitoitsuEnabled,
    ruleset,
  );

  const pressure = getTablePressureLevel(observation, ruleset);
  let isYakumanThreatPresent = false;
  let isRiichiOpponentPresent = false;
  for (const opponent of observation.opponents) {
    if (opponent.isInRiichi) {
      isRiichiOpponentPresent = true;
    }
    if (getOpponentThreatLevel(opponent, observation, ruleset) === CpuOpponentThreatLevel.Yakuman) {
      isYakumanThreatPresent = true;
    }
  }

  const isWeakHand = shanten >= 2;
  if (isYakumanThreatPresent && shanten > 0) {
    return CpuPushFoldMode.Fold;
  }
  if (isRiichiOpponentPresent && isWeakHand) {
    return CpuPushFoldMode.Fold;
  }
  if (pressure >= FOLD_PRESSURE_THRESHOLD && shanten >= 1) {
    return CpuPushFoldMode.Fold;
  }
  return CpuPushFoldMode.Push;
}
