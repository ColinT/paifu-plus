import {
  RIICHI_DEAD_WALL_TILE_COUNT,
  WallTilePosition,
  getWallTileAtPerimeterStack,
  type Wall,
  type WallBreak,
  type WallTile,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getBrokenWallStackPerimeterIndex, WALL_PERIMETER_ORIGINAL_SEATS } from './wall-break.js';

/** Index within the fourteen-tile dead wall (from the live-wall side). */
export enum RiichiDeadWallSlotIndex {
  Rinshan0 = 0,
  Rinshan1 = 1,
  Rinshan2 = 2,
  Rinshan3 = 3,
  FirstDoraIndicator = 4,
  FirstUraIndicator = 5,
  SecondDoraIndicator = 6,
  SecondUraIndicator = 7,
  ThirdDoraIndicator = 8,
  ThirdUraIndicator = 9,
  FourthDoraIndicator = 10,
  FourthUraIndicator = 11,
  Reserve0 = 12,
  Reserve1 = 13,
}

/** Yonma: initial dora stack is three stacks before the wall-break stack on the perimeter ring. */
export const YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK = 3;

/** Sanma (not implemented): five stacks before the wall-break stack. */
export const SANMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK = 5;

export function getTotalPerimeterStackCount(stacksPerSide: number): number {
  return stacksPerSide * WALL_PERIMETER_ORIGINAL_SEATS.length;
}

/** `(wallBreakStack − offset) mod totalStacks` on the flattened perimeter ring. */
export function getInitialDoraIndicatorStackIndex(
  wallBreak: WallBreak,
  stacksPerSide: number,
  stackOffsetBeforeWallBreak: number = YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK,
): number {
  const totalStacks = getTotalPerimeterStackCount(stacksPerSide);
  const wallBreakStack = getBrokenWallStackPerimeterIndex(wallBreak, stacksPerSide);
  return (wallBreakStack - stackOffsetBeforeWallBreak + totalStacks) % totalStacks;
}

export function getInitialDoraStacksFromWallEndForYonma(): number {
  return YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK;
}

export function getInitialDoraStacksFromWallEndForSanma(): number {
  return SANMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK;
}

export function getRiichiInitialDoraIndicatorDeadWallIndex(): number {
  return RiichiDeadWallSlotIndex.FirstDoraIndicator;
}

export function getRiichiInitialUraIndicatorDeadWallIndex(): number {
  return RiichiDeadWallSlotIndex.FirstUraIndicator;
}

/** Kan-dora indicator slot in the dead wall after `kanCountAfterDeal` kans (1 = first kan after deal). */
export function getRiichiKanDoraIndicatorDeadWallIndex(kanCountAfterDeal: number): number {
  if (kanCountAfterDeal <= 0) {
    throw new Error('kanCountAfterDeal must be positive for kan-dora reveal');
  }
  const doraIndex = RiichiDeadWallSlotIndex.FirstDoraIndicator + kanCountAfterDeal * 2;
  if (doraIndex >= RIICHI_DEAD_WALL_TILE_COUNT) {
    return -1;
  }
  return doraIndex;
}

export function getInitialDoraIndicatorWallTile(
  wall: Wall,
  wallBreak: WallBreak,
  stacksPerSide: number,
  stackOffsetBeforeWallBreak: number = YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK,
): WallTile {
  const stackIndex = getInitialDoraIndicatorStackIndex(
    wallBreak,
    stacksPerSide,
    stackOffsetBeforeWallBreak,
  );
  const wallTile = getWallTileAtPerimeterStack(wall, stackIndex, WallTilePosition.Top);
  if (wallTile === undefined) {
    throw new Error('initial dora indicator tile missing from wall');
  }
  return wallTile;
}

export function getInitialUraIndicatorWallTile(
  wall: Wall,
  wallBreak: WallBreak,
  stacksPerSide: number,
  stackOffsetBeforeWallBreak: number = YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK,
): WallTile {
  const stackIndex = getInitialDoraIndicatorStackIndex(
    wallBreak,
    stacksPerSide,
    stackOffsetBeforeWallBreak,
  );
  const wallTile = getWallTileAtPerimeterStack(wall, stackIndex, WallTilePosition.Bottom);
  if (wallTile === undefined) {
    throw new Error('initial ura indicator tile missing from wall');
  }
  return wallTile;
}

export function splitTrailingRiichiDeadWall(orderedRemainingTileIds: readonly TileId[]): {
  readonly liveWallTileIds: readonly TileId[];
  readonly deadWallTileIds: readonly TileId[];
} {
  if (orderedRemainingTileIds.length < RIICHI_DEAD_WALL_TILE_COUNT) {
    throw new Error('wall too short for riichi dead wall');
  }
  const liveWallTileIds = orderedRemainingTileIds.slice(
    0,
    orderedRemainingTileIds.length - RIICHI_DEAD_WALL_TILE_COUNT,
  );
  const deadWallTileIds = orderedRemainingTileIds.slice(-RIICHI_DEAD_WALL_TILE_COUNT);
  return { liveWallTileIds, deadWallTileIds };
}
