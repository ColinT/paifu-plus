import type { MatchRuleset } from '@paifu/riichi-core';
import type { OriginalSeat, TileId } from '@paifu/riichi-core';
import { CpuOpponentThreatLevel } from './cpu-opponent-threat-level.js';
import type { CpuSeatObservation } from './cpu-seat-observation.js';
import { getOpponentThreatLevel } from './get-opponent-threat.js';

const GYAKUTEN_POINTS_BY_THREAT: Record<CpuOpponentThreatLevel, number> = {
  [CpuOpponentThreatLevel.Low]: 2_000,
  [CpuOpponentThreatLevel.Medium]: 5_000,
  [CpuOpponentThreatLevel.High]: 8_000,
  [CpuOpponentThreatLevel.Yakuman]: 32_000,
};

function isTileGenbutsuForOpponent(
  discardTileId: TileId,
  opponentDiscardedTileIds: readonly TileId[],
  ruleset: MatchRuleset,
): boolean {
  const canonical = ruleset.getAgariCanonicalTileId(discardTileId);
  for (const discardedTileId of opponentDiscardedTileIds) {
    if (ruleset.getAgariCanonicalTileId(discardedTileId) === canonical) {
      return true;
    }
  }
  return false;
}

/** Seat-fair upper-bound deal-in cost when `attackerSeat` wins on `discardTileId`. */
export function getGyakutenRonValueEstimate(
  observation: CpuSeatObservation,
  attackerSeat: OriginalSeat,
  discardTileId: TileId,
  ruleset: MatchRuleset,
): number {
  const opponent = observation.opponents.find((entry) => entry.originalSeat === attackerSeat);
  if (opponent === undefined) {
    return 0;
  }
  const opponentDiscardTileIds = opponent.discards.map((discard) => discard.tileId);
  if (isTileGenbutsuForOpponent(discardTileId, opponentDiscardTileIds, ruleset)) {
    return 0;
  }

  const threat = getOpponentThreatLevel(opponent, observation, ruleset);
  let dangerWeight = 1;
  if (!opponent.isInRiichi && threat === CpuOpponentThreatLevel.Low) {
    dangerWeight = 0.25;
  }
  if (opponent.isInRiichi) {
    dangerWeight = 1;
  }

  return GYAKUTEN_POINTS_BY_THREAT[threat] * dangerWeight;
}

export function getDangerWeightForDiscardTile(
  observation: CpuSeatObservation,
  discardTileId: TileId,
  ruleset: MatchRuleset,
): number {
  let totalGyakuten = 0;
  for (const opponent of observation.opponents) {
    totalGyakuten += getGyakutenRonValueEstimate(
      observation,
      opponent.originalSeat,
      discardTileId,
      ruleset,
    );
  }
  return totalGyakuten;
}
