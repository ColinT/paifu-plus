import { getRoundWindForRoundIndex, getSeatWindForOriginalSeat } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getHonorTileIdForWind } from '../../agari/get-honor-tile-id-for-wind.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import { getCpuHandCanonicalTileCounts } from './get-cpu-hand-canonical-tile-counts.js';

const CPU_DRAGON_CANONICAL_TILE_IDS: readonly TileId[] = [
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

function isTripletOrKanPossibleForTileId(
  counts: Map<TileId, number>,
  canonicalTileId: TileId,
): boolean {
  return (counts.get(canonicalTileId) ?? 0) >= 2;
}

export function isCpuSangenYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  const counts = getCpuHandCanonicalTileCounts(context, ruleset);
  for (const dragonTileId of CPU_DRAGON_CANONICAL_TILE_IDS) {
    if (isTripletOrKanPossibleForTileId(counts, dragonTileId)) {
      return true;
    }
  }
  return false;
}

export function isCpuJikazeYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  const seatWind = getSeatWindForOriginalSeat(context.originalSeat, context.dealerOriginalSeat);
  const windTileId = ruleset.getAgariCanonicalTileId(getHonorTileIdForWind(seatWind));
  const counts = getCpuHandCanonicalTileCounts(context, ruleset);
  return isTripletOrKanPossibleForTileId(counts, windTileId);
}

export function isCpuBakazeYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  const roundWind = getRoundWindForRoundIndex(context.round);
  const windTileId = ruleset.getAgariCanonicalTileId(getHonorTileIdForWind(roundWind));
  const counts = getCpuHandCanonicalTileCounts(context, ruleset);
  return isTripletOrKanPossibleForTileId(counts, windTileId);
}
