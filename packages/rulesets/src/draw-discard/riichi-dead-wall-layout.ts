import {
  RIICHI_DEAD_WALL_TILE_COUNT,
  WallTilePosition,
  getWallTileAtPerimeterStack,
  type Wall,
  type WallTile,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { WALL_PERIMETER_ORIGINAL_SEATS } from './wall-break.js';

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

/** Yonma: face-up dora is the top tile of the 3rd-last stack on the full perimeter ring. */
export const YONMA_INITIAL_DORA_STACKS_FROM_RING_END = 3;

/** Sanma (not implemented): top tile of the 5th-last stack. */
export const SANMA_INITIAL_DORA_STACKS_FROM_RING_END = 5;

export function getPerimeterStackIndexNthFromRingEnd(
  stacksPerSide: number,
  stacksFromRingEnd: number,
): number {
  const perimeterStackCount = stacksPerSide * WALL_PERIMETER_ORIGINAL_SEATS.length;
  if (stacksFromRingEnd <= 0 || stacksFromRingEnd > perimeterStackCount) {
    throw new Error('stacksFromRingEnd is out of range for perimeter stack count');
  }
  return perimeterStackCount - stacksFromRingEnd;
}

export function getInitialDoraStacksFromWallEndForYonma(): number {
  return YONMA_INITIAL_DORA_STACKS_FROM_RING_END;
}

export function getInitialDoraStacksFromWallEndForSanma(): number {
  return SANMA_INITIAL_DORA_STACKS_FROM_RING_END;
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
  stacksPerSide: number,
  stacksFromRingEnd: number = YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
): WallTile {
  const perimeterStackIndex = getPerimeterStackIndexNthFromRingEnd(
    stacksPerSide,
    stacksFromRingEnd,
  );
  const wallTile = getWallTileAtPerimeterStack(wall, perimeterStackIndex, WallTilePosition.Top);
  if (wallTile === undefined) {
    throw new Error('initial dora indicator tile missing from wall');
  }
  return wallTile;
}

export function getInitialUraIndicatorWallTile(
  wall: Wall,
  stacksPerSide: number,
  stacksFromRingEnd: number = YONMA_INITIAL_DORA_STACKS_FROM_RING_END,
): WallTile {
  const perimeterStackIndex = getPerimeterStackIndexNthFromRingEnd(
    stacksPerSide,
    stacksFromRingEnd,
  );
  const wallTile = getWallTileAtPerimeterStack(wall, perimeterStackIndex, WallTilePosition.Bottom);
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
