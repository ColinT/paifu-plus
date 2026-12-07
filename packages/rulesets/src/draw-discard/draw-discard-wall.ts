import {
  drawFromWall,
  getOriginalToKyokuSeatMap,
  OriginalSeat,
  seatIndexToOriginalSeat,
  seededRandom,
  shuffleWall,
  sortHand,
  KyokuEventKind,
  type DealKyokuEvent,
  type MatchTileset,
  type SeatIndex,
  type TileId,
} from '@paifu/riichi-core';

const YONMA_SEAT_COUNT = 4;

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

  for (let seatIndex = 0; seatIndex < YONMA_SEAT_COUNT; seatIndex += 1) {
    const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, dealerOriginalSeat);
    const tileCount = seatIndex === 0 ? 14 : 13;
    const draw = drawFromWall(liveWall, tileCount);
    liveWall = draw.remaining;
    concealed[original] = sortHand(catalog, draw.drawn);
  }

  return {
    kind: KyokuEventKind.Deal,
    dealerOriginalSeat,
    seatMap: getOriginalToKyokuSeatMap(dealerOriginalSeat),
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
