import { getRoundWindForRoundIndex, getSeatWindForOriginalSeat } from '@paifu/game-protocol';
import type { KyokuState, OriginalSeat } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from '../agari/agari-interpretation.js';
import { AgariMeldGroupKind } from '../agari/agari-meld-group-kind.js';
import { AgariStandardWaitKind } from '../agari/agari-standard-wait-kind.js';
import { getAgariCanonicalTileId } from '../agari/agari-canonical-tile-id.js';
import { getStandardWaitKindForInterpretation } from '../agari/get-standard-wait-kind-for-interpretation.js';
import { getHonorTileIdForWind } from '../agari/get-honor-tile-id-for-wind.js';
import { isStandardPinfuShapeForInterpretation } from '../agari/is-standard-pinfu-shape-for-interpretation.js';
import type { AgariYakuContext } from '../agari/agari-yaku-context.js';
import { isTerminalOrHonorAgariTile } from '../agari/agari-tile-sets.js';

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

export function getFuForStandardInterpretation(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  interpretation: StandardAgariInterpretation,
  context: AgariYakuContext,
): number {
  const isTsumo = context.isTsumo;
  const waitKind = getStandardWaitKindForInterpretation(interpretation, context.winningTileId);
  if (
    isStandardPinfuShapeForInterpretation(interpretation, context) &&
    waitKind === AgariStandardWaitKind.Ryanmen
  ) {
    return isTsumo ? 20 : 30;
  }

  let fu = 20;
  if (interpretation.openMeldGroups.length > 0) {
    fu += 10;
  }

  for (const group of interpretation.openMeldGroups) {
    if (group.kind === AgariMeldGroupKind.Triplet) {
      const tileId = group.tileIds[0];
      if (tileId !== undefined) {
        fu += fuForTriplet(true, tileId);
      }
    }
  }
  for (const group of interpretation.concealedMeldGroups) {
    if (group.kind === AgariMeldGroupKind.Triplet) {
      const tileId = group.tileIds[0];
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
    pairTileId === getHonorTileIdForWind(roundWind) ||
    pairTileId === getHonorTileIdForWind(seatWind)
  ) {
    fu += 2;
  }

  if (
    waitKind === AgariStandardWaitKind.Kanchan ||
    waitKind === AgariStandardWaitKind.Penchan ||
    waitKind === AgariStandardWaitKind.Tanki
  ) {
    fu += 2;
  }

  if (isTsumo) {
    fu += 2;
  }

  fu = Math.ceil(fu / 10) * 10;
  if (!isTsumo && fu === 20) {
    fu = 30;
  }
  if (fu < 30) {
    fu = 30;
  }
  return fu;
}
