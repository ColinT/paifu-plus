import { GameActionKind, MeldKind } from '@paifu/game-protocol';
import { getRoundWindForRoundIndex, getSeatWindForOriginalSeat } from '@paifu/game-protocol';
import type { MatchRuleset, TileGameAction } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getHonorTileIdForWind } from '../../agari/get-honor-tile-id-for-wind.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';

type OpenCallAction =
  | Extract<TileGameAction, { kind: GameActionKind.Pon }>
  | Extract<TileGameAction, { kind: GameActionKind.Chi }>
  | Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>;

const CPU_YAKUHAI_DRAGON_TILE_IDS: readonly TileId[] = [
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

function isYakuhaiCanonicalTileId(
  ruleset: MatchRuleset,
  canonicalTileId: TileId,
  originalSeat: CpuOpenHandYakuContext['originalSeat'],
  dealerOriginalSeat: CpuOpenHandYakuContext['dealerOriginalSeat'],
  round: number,
): boolean {
  for (const dragonTileId of CPU_YAKUHAI_DRAGON_TILE_IDS) {
    if (canonicalTileId === dragonTileId) {
      return true;
    }
  }
  const roundWind = getRoundWindForRoundIndex(round);
  const seatWind = getSeatWindForOriginalSeat(originalSeat, dealerOriginalSeat);
  return (
    canonicalTileId === ruleset.getAgariCanonicalTileId(getHonorTileIdForWind(roundWind)) ||
    canonicalTileId === ruleset.getAgariCanonicalTileId(getHonorTileIdForWind(seatWind))
  );
}

export function isCpuYakuhaiLockInFromOpenCall(
  ruleset: MatchRuleset,
  beforeContext: CpuOpenHandYakuContext,
  afterContext: CpuOpenHandYakuContext,
  action: OpenCallAction,
): boolean {
  if (action.kind === GameActionKind.Chi) {
    return false;
  }
  const newestMeld = afterContext.melds[afterContext.melds.length - 1];
  if (newestMeld === undefined) {
    return false;
  }
  const meldKind = newestMeld.kind;
  if (meldKind !== MeldKind.Pon && meldKind !== MeldKind.Daiminkan) {
    return false;
  }
  const ponTileId = newestMeld.tiles[0]?.tileId;
  if (ponTileId === undefined) {
    return false;
  }
  const canonicalTileId = ruleset.getAgariCanonicalTileId(ponTileId);
  if (
    !isYakuhaiCanonicalTileId(
      ruleset,
      canonicalTileId,
      afterContext.originalSeat,
      afterContext.dealerOriginalSeat,
      afterContext.round,
    )
  ) {
    return false;
  }
  if (beforeContext.melds.length >= afterContext.melds.length) {
    return false;
  }
  return true;
}
