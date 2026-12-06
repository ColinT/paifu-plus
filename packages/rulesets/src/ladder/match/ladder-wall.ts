import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  drawFromWall,
  originalSeatToKyokuSeat,
  seededRandom,
  shuffleWall,
  sortHand,
  type MatchTileset,
  type TileId,
} from '@paifu/riichi-core';
import type { KyokuSeat } from '@paifu/riichi-core';
import type { DealKyokuEvent } from '@paifu/riichi-core';
import { seatIndexToOriginalSeat } from '@paifu/riichi-core';
import type { SeatIndex } from '@paifu/riichi-core';

export function dealerOriginalSeatForRound(roundIndex: number): OriginalSeat {
  return ORIGINAL_SEATS_COMPASS_ORDER[roundIndex % 4]!;
}

/** Ladder v1: shuffle compass assignment metadata (chairs stay E/S/W/N). */
export function assignRandomSeats(seed: string): readonly OriginalSeat[] {
  const seats = [...ORIGINAL_SEATS_COMPASS_ORDER];
  const random = seededRandom(`${seed}:seats`);
  for (let index = seats.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [seats[index], seats[swap]] = [seats[swap]!, seats[index]!];
  }
  return seats;
}

export function buildSeatMap(dealerOriginalSeat: OriginalSeat): Record<OriginalSeat, KyokuSeat> {
  const seatMap = {} as Record<OriginalSeat, KyokuSeat>;
  for (const original of ORIGINAL_SEATS_COMPASS_ORDER) {
    seatMap[original] = originalSeatToKyokuSeat(original, dealerOriginalSeat);
  }
  return seatMap;
}

export function generateStandardDeal(params: {
  tileset: MatchTileset;
  roundIndex: number;
  honba: number;
  riichiSticks: number;
  seed: string;
}): DealKyokuEvent {
  const catalog = params.tileset.catalog;
  const shuffled = shuffleWall([...params.tileset.wall], seededRandom(params.seed));
  const { drawn: deadWall, remaining: afterDead } = drawFromWall(shuffled, 14);
  let liveWall = afterDead;
  const doraIndicators = [deadWall[4]!];
  const uraIndicators = [deadWall[5]!];

  const dealerOriginalSeat = dealerOriginalSeatForRound(params.roundIndex);
  const concealed: Partial<Record<OriginalSeat, TileId[]>> = {};

  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, dealerOriginalSeat);
    const tileCount = seatIndex === 0 ? 14 : 13;
    const draw = drawFromWall(liveWall, tileCount);
    liveWall = draw.remaining;
    concealed[original] = sortHand(catalog, draw.drawn);
  }

  return {
    kind: 'deal',
    dealerOriginalSeat,
    seatMap: buildSeatMap(dealerOriginalSeat),
    roundIndex: params.roundIndex,
    honba: params.honba,
    riichiSticks: params.riichiSticks,
    concealed,
    wall: liveWall,
    deadWall,
    doraIndicators,
    uraIndicators,
    seed: params.seed,
  };
}
