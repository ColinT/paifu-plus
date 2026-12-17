import {
  createWallFromOrderedWallTiles,
  drawFromWall,
  getOriginalToKyokuSeatMap,
  getOrderedIndexOfWallTileAtPerimeterStack,
  getWallDeadWallTileIds,
  getWallLiveTileIds,
  getWallOrderedTileIds,
  mapShuffledTileIdsToCanonicalWallTiles,
  MatchWallPolicyKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  refreshDeadWallFlags,
  revealWallTileAtOrderedIndex,
  RIICHI_DEAD_WALL_TILE_COUNT,
  seededRandom,
  shuffleWall,
  sortHand,
  KyokuEventKind,
  type DeadWallSlotPhysicalPosition,
  type DealKyokuEvent,
  type MatchRuleset,
  type MatchTileset,
  type TileId,
  type Wall,
} from '@paifu/riichi-core';
import { rollDice } from './dice-roll.js';
import {
  computeWallBreak,
  rotateWallTilesToLiveStart,
  WALL_TILES_PER_STACK,
} from './wall-break.js';
import { applyRiichiDeadWallPerimeterLayoutToWall } from './apply-riichi-dead-wall-perimeter-layout.js';
import {
  getInitialDoraIndicatorWallTile,
  getInitialUraIndicatorWallTile,
  getRiichiDeadWallSlotLayoutFromWallBreak,
} from './riichi-dead-wall-layout.js';
import {
  getSmokeEastAnkanWallBuildOverrides,
  isSmokeEastAnkanMatchSeed,
} from './smoke-east-ankan-deal.js';

export type DrawDiscardWallBuildParams = {
  readonly tileset: MatchTileset;
  readonly seed: string;
  readonly normalHandSize: number;
  readonly diceCount: number;
  readonly wallPolicy: MatchWallPolicyKind;
};

type DealWallBuildResult = {
  readonly wall: Wall;
  readonly wallBreak: DealKyokuEvent['wallBreak'];
  readonly diceRoll: DealKyokuEvent['diceRoll'];
  readonly stacksPerSide: number;
};

function resolveWallBuildInputs(params: DrawDiscardWallBuildParams): {
  readonly diceRoll: DealKyokuEvent['diceRoll'];
  readonly wallBreak: DealKyokuEvent['wallBreak'];
  readonly shuffled: readonly TileId[];
  readonly stacksPerSide: number;
} {
  const stacksPerSide =
    params.tileset.wallTileIds.length /
    (ORIGINAL_SEATS_COMPASS_ORDER.length * WALL_TILES_PER_STACK);
  if (isSmokeEastAnkanMatchSeed(params.seed)) {
    const smoke = getSmokeEastAnkanWallBuildOverrides(params.tileset, stacksPerSide);
    return {
      diceRoll: smoke.diceRoll,
      wallBreak: smoke.wallBreak,
      shuffled: smoke.shuffledTileIds,
      stacksPerSide,
    };
  }
  const random = seededRandom(params.seed);
  const diceRoll = rollDice(params.diceCount, random);
  const shuffled = shuffleWall([...params.tileset.wallTileIds], random);
  const dealerOriginalSeat = OriginalSeat.East;
  const wallBreak = computeWallBreak(dealerOriginalSeat, diceRoll.total, stacksPerSide);
  return { diceRoll, wallBreak, shuffled, stacksPerSide };
}

function buildWallAfterDealHands(params: DrawDiscardWallBuildParams): DealWallBuildResult {
  const dealerOriginalSeat = OriginalSeat.East;
  const { diceRoll, wallBreak, shuffled, stacksPerSide } = resolveWallBuildInputs(params);
  const canonicalTiles = mapShuffledTileIdsToCanonicalWallTiles(shuffled);
  const rotatedTiles = rotateWallTilesToLiveStart(canonicalTiles, wallBreak, stacksPerSide);
  let wall = createWallFromOrderedWallTiles(rotatedTiles, wallBreak);

  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const tileCount =
      originalSeat === dealerOriginalSeat ? params.normalHandSize : params.normalHandSize - 1;
    const draw = drawFromWall(wall, tileCount, 0);
    wall = draw.wall;
  }

  if (params.wallPolicy === MatchWallPolicyKind.RiichiFourteenTileDeadWall) {
    wall = refreshDeadWallFlags(wall, RIICHI_DEAD_WALL_TILE_COUNT);
    wall = applyRiichiDeadWallPerimeterLayoutToWall(wall, wallBreak, stacksPerSide);
    const doraWallTile = getInitialDoraIndicatorWallTile(wall, wallBreak, stacksPerSide);
    const doraOrderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
      wall,
      doraWallTile.stackIndex,
      doraWallTile.positionInStack,
    );
    if (doraOrderedIndex >= 0) {
      wall = revealWallTileAtOrderedIndex(wall, doraOrderedIndex);
    }
  }

  return { wall, wallBreak, diceRoll, stacksPerSide };
}

export function generateDrawDiscardDeal(params: DrawDiscardWallBuildParams): DealKyokuEvent {
  const catalog = params.tileset.catalog;
  const dealerOriginalSeat = OriginalSeat.East;
  const { diceRoll, wallBreak, shuffled, stacksPerSide } = resolveWallBuildInputs(params);
  const canonicalTiles = mapShuffledTileIdsToCanonicalWallTiles(shuffled);
  const rotatedTiles = rotateWallTilesToLiveStart(canonicalTiles, wallBreak, stacksPerSide);
  let wall = createWallFromOrderedWallTiles(rotatedTiles, wallBreak);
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

  let wallTileIds: readonly TileId[] = getWallOrderedTileIds(wall);
  let deadWallTileIds: readonly TileId[] = [];
  let riichiDeadWallSlotLayout: readonly DeadWallSlotPhysicalPosition[] = [];
  let doraIndicatorTileIds: readonly TileId[] = [];
  let uraIndicatorTileIds: readonly TileId[] = [];

  if (params.wallPolicy === MatchWallPolicyKind.RiichiFourteenTileDeadWall) {
    wall = refreshDeadWallFlags(wall, RIICHI_DEAD_WALL_TILE_COUNT);
    wall = applyRiichiDeadWallPerimeterLayoutToWall(wall, wallBreak, stacksPerSide);
    riichiDeadWallSlotLayout = getRiichiDeadWallSlotLayoutFromWallBreak(wallBreak, stacksPerSide);
    const doraWallTile = getInitialDoraIndicatorWallTile(wall, wallBreak, stacksPerSide);
    const uraWallTile = getInitialUraIndicatorWallTile(wall, wallBreak, stacksPerSide);
    const doraOrderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
      wall,
      doraWallTile.stackIndex,
      doraWallTile.positionInStack,
    );
    if (doraOrderedIndex >= 0) {
      wall = revealWallTileAtOrderedIndex(wall, doraOrderedIndex);
    }
    wallTileIds = getWallLiveTileIds(wall, RIICHI_DEAD_WALL_TILE_COUNT);
    deadWallTileIds = getWallDeadWallTileIds(wall, RIICHI_DEAD_WALL_TILE_COUNT);
    doraIndicatorTileIds = [doraWallTile.tileId];
    uraIndicatorTileIds = [uraWallTile.tileId];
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
    riichiDeadWallSlotLayout,
    doraIndicatorTileIds,
    uraIndicatorTileIds,
    seed: params.seed,
  };
}

export function createWallFromDealEvent(deal: DealKyokuEvent, ruleset: MatchRuleset): Wall {
  return buildWallAfterDealHands({
    tileset: ruleset.tileset,
    seed: deal.seed,
    normalHandSize: ruleset.normalHandSize,
    diceCount: deal.diceRoll.values.length,
    wallPolicy: ruleset.wallPolicy,
  }).wall;
}
