import {
  createWall,
  drawFromWall,
  getOriginalToKyokuSeatMap,
  getWallLiveTileIds,
  getWallOrderedTileIds,
  MatchWallPolicyKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  revealWallTileAtOrderedIndex,
  seededRandom,
  shuffleWall,
  sortHand,
  KyokuEventKind,
  type DealKyokuEvent,
  type MatchTileset,
  type TileId,
  type Wall,
} from '@paifu/riichi-core';
import { rollDice } from './dice-roll.js';
import { computeWallBreak, rotateWallToLiveStart, WALL_TILES_PER_STACK } from './wall-break.js';
import {
  getRiichiInitialDoraIndicatorDeadWallIndex,
  getRiichiInitialUraIndicatorDeadWallIndex,
  splitTrailingRiichiDeadWall,
} from './riichi-dead-wall-layout.js';

export function generateDrawDiscardDeal(params: {
  tileset: MatchTileset;
  seed: string;
  normalHandSize: number;
  diceCount: number;
  wallPolicy: MatchWallPolicyKind;
}): DealKyokuEvent {
  const catalog = params.tileset.catalog;
  const dealerOriginalSeat = OriginalSeat.East;
  const random = seededRandom(params.seed);
  const diceRoll = rollDice(params.diceCount, random);
  const shuffled = shuffleWall([...params.tileset.wallTileIds], random);
  const stacksPerSide =
    shuffled.length / (ORIGINAL_SEATS_COMPASS_ORDER.length * WALL_TILES_PER_STACK);
  const wallBreak = computeWallBreak(dealerOriginalSeat, diceRoll.total, stacksPerSide);
  let wall = createWall(rotateWallToLiveStart(shuffled, wallBreak, stacksPerSide), wallBreak);
  const concealed: Partial<Record<OriginalSeat, TileId[]>> = {};

  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const tileCount =
      originalSeat === dealerOriginalSeat ? params.normalHandSize : params.normalHandSize - 1;
    const draw = drawFromWall(wall, tileCount, 0);
    wall = draw.wall;
    const drawn = draw.drawn;
    concealed[originalSeat] =
      drawn.length === params.normalHandSize
        ? sortHand(catalog, drawn.slice(0, -1), drawn[drawn.length - 1])
        : sortHand(catalog, drawn);
  }

  const orderedRemaining = getWallOrderedTileIds(wall);
  let wallTileIds: readonly TileId[] = orderedRemaining;
  let deadWallTileIds: readonly TileId[] = [];
  let doraIndicatorTileIds: readonly TileId[] = [];
  let uraIndicatorTileIds: readonly TileId[] = [];

  if (params.wallPolicy === MatchWallPolicyKind.RiichiFourteenTileDeadWall) {
    const split = splitTrailingRiichiDeadWall(orderedRemaining);
    wallTileIds = split.liveWallTileIds;
    deadWallTileIds = split.deadWallTileIds;
    const firstDoraIndex = getRiichiInitialDoraIndicatorDeadWallIndex();
    const firstUraIndex = getRiichiInitialUraIndicatorDeadWallIndex();
    doraIndicatorTileIds = [deadWallTileIds[firstDoraIndex]!];
    uraIndicatorTileIds = [deadWallTileIds[firstUraIndex]!];
  }

  return {
    kind: KyokuEventKind.Deal,
    dealerOriginalSeat,
    seatMap: getOriginalToKyokuSeatMap(dealerOriginalSeat),
    roundIndex: 0,
    honba: 0,
    riichiSticks: 0,
    diceRoll,
    wallBreak,
    concealed,
    wallTileIds,
    deadWallTileIds,
    doraIndicatorTileIds,
    uraIndicatorTileIds,
    seed: params.seed,
  };
}

export function createWallFromDealEvent(deal: DealKyokuEvent): Wall {
  const orderedTileIds = [...deal.wallTileIds, ...deal.deadWallTileIds];
  let wall = createWall(orderedTileIds, deal.wallBreak);
  const liveLength = deal.wallTileIds.length;
  for (const indicatorTileId of deal.doraIndicatorTileIds) {
    const deadWallIndex = deal.deadWallTileIds.indexOf(indicatorTileId);
    if (deadWallIndex >= 0) {
      wall = revealWallTileAtOrderedIndex(wall, liveLength + deadWallIndex);
    }
  }
  return wall;
}
