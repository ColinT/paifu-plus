import { getRoundWindForRoundIndex, getSeatWindForOriginalSeat, Wind } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';
import { isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';

function getWindTileIdForWind(wind: Wind): TileId {
  switch (wind) {
    case Wind.East:
      return TileId.HonorEast;
    case Wind.South:
      return TileId.HonorSouth;
    case Wind.West:
      return TileId.HonorWest;
    case Wind.North:
      return TileId.HonorNorth;
  }
}

function isDragonPairTile(tileId: TileId): boolean {
  const canonical = getAgariCanonicalTileId(tileId);
  return (
    canonical === TileId.HonorHaku ||
    canonical === TileId.HonorHatsu ||
    canonical === TileId.HonorChun
  );
}

function fuForTriplet(isOpen: boolean, tripletTileId: TileId): number {
  const canonical = getAgariCanonicalTileId(tripletTileId);
  const terminalOrHonor = isTerminalOrHonorAgariTile(canonical);
  if (isOpen) {
    return 4;
  }
  return terminalOrHonor ? 8 : 4;
}

/**
 * Standard-hand fu (wait type not refined — ryanmen assumed until interpretation carries wait metadata).
 */
export function calculateFuForStandardInterpretation(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  interpretation: StandardAgariInterpretation,
  isTsumo: boolean,
): number {
  let fu = 20;
  if (interpretation.openMeldGroups.length > 0) {
    fu += 10;
  }

  for (const group of interpretation.openMeldGroups) {
    if (group.kind === AgariMeldGroupKind.Triplet) {
      const tileId = group.tiles[0];
      if (tileId !== undefined) {
        fu += fuForTriplet(true, tileId);
      }
    }
  }
  for (const group of interpretation.concealedMeldGroups) {
    if (group.kind === AgariMeldGroupKind.Triplet) {
      const tileId = group.tiles[0];
      if (tileId !== undefined) {
        fu += fuForTriplet(false, tileId);
      }
    }
  }

  const pairTileId = getAgariCanonicalTileId(interpretation.pairTileId);
  const roundWind = getRoundWindForRoundIndex(kyoku.round);
  const seatWind = getSeatWindForOriginalSeat(winnerOriginalSeat, kyoku.dealerOriginalSeat);
  if (
    isDragonPairTile(pairTileId) ||
    pairTileId === getWindTileIdForWind(roundWind) ||
    pairTileId === getWindTileIdForWind(seatWind)
  ) {
    fu += 2;
  }

  if (isTsumo) {
    fu += 2;
  }

  fu = Math.ceil(fu / 10) * 10;
  if (fu < 30) {
    fu = 30;
  }
  return fu;
}
