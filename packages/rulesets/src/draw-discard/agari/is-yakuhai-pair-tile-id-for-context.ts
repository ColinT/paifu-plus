import { getRoundWindForRoundIndex, getSeatWindForOriginalSeat } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { getHonorTileIdForWind } from './get-honor-tile-id-for-wind.js';

function isDragonPairTileId(canonicalPairTileId: TileId): boolean {
  return (
    canonicalPairTileId === TileId.HonorHaku ||
    canonicalPairTileId === TileId.HonorHatsu ||
    canonicalPairTileId === TileId.HonorChun
  );
}

export function isYakuhaiPairTileIdForContext(
  ruleset: MatchRuleset,
  pairTileId: TileId,
  context: AgariYakuContext,
): boolean {
  const canonicalPairTileId = ruleset.getAgariCanonicalTileId(pairTileId);
  if (isDragonPairTileId(canonicalPairTileId)) {
    return true;
  }
  const roundWind = getRoundWindForRoundIndex(context.round);
  const seatWind = getSeatWindForOriginalSeat(
    context.winnerOriginalSeat,
    context.dealerOriginalSeat,
  );
  return (
    canonicalPairTileId === getHonorTileIdForWind(roundWind) ||
    canonicalPairTileId === getHonorTileIdForWind(seatWind)
  );
}
