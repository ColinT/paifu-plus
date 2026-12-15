import {
  createWall,
  drawFromWall,
  getOriginalToKyokuSeatMap,
  getWallLiveTileIds,
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  seededRandom,
  shuffleWall,
  sortHand,
  KyokuEventKind,
  type DealKyokuEvent,
  type MatchTileset,
  type TileId,
} from '@paifu/riichi-core';
import { rollDice } from './dice-roll.js';
import { computeWallBreak, rotateWallToLiveStart, WALL_TILES_PER_STACK } from './wall-break.js';

/** One live wall only (no dead wall / dora) for the draw-discard demo. */
export function generateDrawDiscardDeal(params: {
  tileset: MatchTileset;
  seed: string;
  normalHandSize: number;
  diceCount: number;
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
    const draw = drawFromWall(wall, tileCount);
    wall = draw.wall;
    const drawn = draw.drawn;
    concealed[originalSeat] =
      drawn.length === params.normalHandSize
        ? sortHand(catalog, drawn.slice(0, -1), drawn[drawn.length - 1])
        : sortHand(catalog, drawn);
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
    wallTileIds: getWallLiveTileIds(wall),
    deadWallTileIds: [],
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    seed: params.seed,
  };
}
