import {
  drawFromWall,
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  KYOKU_SEATS_TURN_ORDER,
  seatIndexToOriginalSeat,
  seededRandom,
  shuffleWall,
  sortHand,
  KyokuEventKind,
  type DealKyokuEvent,
  type KyokuSeat,
  type MatchTileset,
  type SeatIndex,
  type TileId,
} from '@paifu/riichi-core';

function identitySeatMap(
  dealerOriginalSeat: OriginalSeat,
): Readonly<Record<OriginalSeat, KyokuSeat>> {
  const seatMap = {} as Record<OriginalSeat, KyokuSeat>;
  for (const original of ORIGINAL_SEATS_COMPASS_ORDER) {
    const seatIndex = ((originalSeatOrdinal(original) -
      originalSeatOrdinal(dealerOriginalSeat) +
      4) %
      4) as SeatIndex;
    seatMap[original] = KYOKU_SEATS_TURN_ORDER[seatIndex]!;
  }
  return seatMap;
}

function originalSeatOrdinal(seat: OriginalSeat): number {
  return ORIGINAL_SEATS_COMPASS_ORDER.indexOf(seat);
}

/** One live wall only (no dead wall / dora) for the draw-discard demo. */
export function generateDrawDiscardDeal(params: {
  tileset: MatchTileset;
  seed: string;
}): DealKyokuEvent {
  const catalog = params.tileset.catalog;
  const dealerOriginalSeat = OriginalSeat.East;
  const shuffled = shuffleWall([...params.tileset.wall], seededRandom(params.seed));
  let liveWall = shuffled;
  const concealed: Partial<Record<OriginalSeat, TileId[]>> = {};

  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, dealerOriginalSeat);
    const tileCount = seatIndex === 0 ? 14 : 13;
    const draw = drawFromWall(liveWall, tileCount);
    liveWall = draw.remaining;
    concealed[original] = sortHand(catalog, draw.drawn);
  }

  return {
    kind: KyokuEventKind.Deal,
    dealerOriginalSeat,
    seatMap: identitySeatMap(dealerOriginalSeat),
    roundIndex: 0,
    honba: 0,
    riichiSticks: 0,
    concealed,
    wall: liveWall,
    deadWall: [],
    doraIndicators: [],
    uraIndicators: [],
    seed: params.seed,
  };
}
