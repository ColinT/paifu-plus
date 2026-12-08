import {
  drawFromWall,
  getOriginalToKyokuSeatMap,
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  seededRandom,
  shuffleWall,
  orderConcealedHand,
  KyokuEventKind,
  type DealKyokuEvent,
  type MatchTileset,
  type TileId,
} from '@paifu/riichi-core';

/** One live wall only (no dead wall / dora) for the draw-discard demo. */
export function generateDrawDiscardDeal(params: {
  tileset: MatchTileset;
  seed: string;
  normalHandSize: number;
}): DealKyokuEvent {
  const catalog = params.tileset.catalog;
  const dealerOriginalSeat = OriginalSeat.East;
  const shuffled = shuffleWall([...params.tileset.wall], seededRandom(params.seed));
  let liveWall = shuffled;
  const concealed: Partial<Record<OriginalSeat, TileId[]>> = {};

  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const tileCount =
      originalSeat === dealerOriginalSeat ? params.normalHandSize : params.normalHandSize - 1;
    const draw = drawFromWall(liveWall, tileCount);
    liveWall = draw.remaining;
    const drawn = draw.drawn;
    concealed[originalSeat] =
      drawn.length === params.normalHandSize
        ? orderConcealedHand(catalog, drawn.slice(0, -1), drawn[drawn.length - 1])
        : orderConcealedHand(catalog, drawn);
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
