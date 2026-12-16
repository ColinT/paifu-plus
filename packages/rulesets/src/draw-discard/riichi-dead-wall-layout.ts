import { RIICHI_DEAD_WALL_TILE_COUNT } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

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
