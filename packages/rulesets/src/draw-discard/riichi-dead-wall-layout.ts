import {
  RIICHI_DEAD_WALL_TILE_COUNT,
  WallTilePosition,
  getWallTileAtPerimeterStack,
  type DeadWallSlotPhysicalPosition,
  type Wall,
  type WallBreak,
  type WallTile,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getBrokenWallStackPerimeterIndex, WALL_PERIMETER_ORIGINAL_SEATS } from './wall-break.js';

/** Named slot within the fourteen-tile dead wall (from the live-wall side). */
export enum RiichiDeadWallSlotIndex {
  Rinshan0 = 'rinshan0',
  Rinshan1 = 'rinshan1',
  Rinshan2 = 'rinshan2',
  Rinshan3 = 'rinshan3',
  FirstDoraIndicator = 'firstDoraIndicator',
  FirstUraIndicator = 'firstUraIndicator',
  SecondDoraIndicator = 'secondDoraIndicator',
  SecondUraIndicator = 'secondUraIndicator',
  ThirdDoraIndicator = 'thirdDoraIndicator',
  ThirdUraIndicator = 'thirdUraIndicator',
  FourthDoraIndicator = 'fourthDoraIndicator',
  FourthUraIndicator = 'fourthUraIndicator',
  Reserve0 = 'reserve0',
  Reserve1 = 'reserve1',
}

const RIICHI_DEAD_WALL_SLOT_ORDINAL_BY_INDEX: Record<RiichiDeadWallSlotIndex, number> = {
  [RiichiDeadWallSlotIndex.Rinshan0]: 0,
  [RiichiDeadWallSlotIndex.Rinshan1]: 1,
  [RiichiDeadWallSlotIndex.Rinshan2]: 2,
  [RiichiDeadWallSlotIndex.Rinshan3]: 3,
  [RiichiDeadWallSlotIndex.FirstDoraIndicator]: 4,
  [RiichiDeadWallSlotIndex.FirstUraIndicator]: 5,
  [RiichiDeadWallSlotIndex.SecondDoraIndicator]: 6,
  [RiichiDeadWallSlotIndex.SecondUraIndicator]: 7,
  [RiichiDeadWallSlotIndex.ThirdDoraIndicator]: 8,
  [RiichiDeadWallSlotIndex.ThirdUraIndicator]: 9,
  [RiichiDeadWallSlotIndex.FourthDoraIndicator]: 10,
  [RiichiDeadWallSlotIndex.FourthUraIndicator]: 11,
  [RiichiDeadWallSlotIndex.Reserve0]: 12,
  [RiichiDeadWallSlotIndex.Reserve1]: 13,
};

/** Draw-order offset within the dead-wall segment (0 = first rinshan slot). */
export function getRiichiDeadWallSlotOrdinal(deadWallSlot: RiichiDeadWallSlotIndex): number {
  return RIICHI_DEAD_WALL_SLOT_ORDINAL_BY_INDEX[deadWallSlot];
}

/** Yonma: initial dora stack is two stacks before the wall-break stack on the perimeter ring. */
export const YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK = 2;

/** Sanma (not implemented): four stacks before the wall-break stack. */
export const SANMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK = 4;

export function getTotalPerimeterStackCount(stacksPerSide: number): number {
  return stacksPerSide * WALL_PERIMETER_ORIGINAL_SEATS.length;
}

/**
 * Flat perimeter stack for a dead-wall layout slot: wall-break stack, then break−1, break−2, …
 * (pairs of top/bottom share one stack). Layout ordinal 0–1 → break, 2–3 → break−1, 4–5 → break−2 (first dora/ura), etc.
 */
export function getPerimeterStackIndexForDeadWallLayoutOrdinal(
  layoutOrdinal: number,
  wallBreak: WallBreak,
  stacksPerSide: number,
): number {
  if (layoutOrdinal < 0 || layoutOrdinal >= RIICHI_DEAD_WALL_TILE_COUNT) {
    throw new Error(`dead-wall layout ordinal ${layoutOrdinal} is out of range`);
  }
  const totalStacks = getTotalPerimeterStackCount(stacksPerSide);
  const wallBreakStack = getBrokenWallStackPerimeterIndex(wallBreak, stacksPerSide);
  const stackOffsetFromWallBreak = Math.floor(layoutOrdinal / 2);
  return (wallBreakStack - stackOffsetFromWallBreak + totalStacks) % totalStacks;
}

export function getWallTilePositionForDeadWallLayoutOrdinal(
  layoutOrdinal: number,
): WallTilePosition {
  return layoutOrdinal % 2 === 0 ? WallTilePosition.Top : WallTilePosition.Bottom;
}

/** First dora indicator stack: `(wallBreakStack − offset) mod totalStacks` (yonma: offset 2). */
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
  return getRiichiDeadWallSlotOrdinal(RiichiDeadWallSlotIndex.FirstDoraIndicator);
}

export function getRiichiInitialUraIndicatorDeadWallIndex(): number {
  return getRiichiDeadWallSlotOrdinal(RiichiDeadWallSlotIndex.FirstUraIndicator);
}

/** Kan-dora indicator slot in the dead wall after `kanCountAfterDeal` kans (1 = first kan after deal). */
export function getRiichiKanDoraIndicatorDeadWallIndex(kanCountAfterDeal: number): number {
  if (kanCountAfterDeal <= 0) {
    throw new Error('kanCountAfterDeal must be positive for kan-dora reveal');
  }
  const doraIndex =
    getRiichiDeadWallSlotOrdinal(RiichiDeadWallSlotIndex.FirstDoraIndicator) +
    kanCountAfterDeal * 2;
  if (doraIndex >= RIICHI_DEAD_WALL_TILE_COUNT) {
    return -1;
  }
  return doraIndex;
}

export function getRiichiDeadWallSlotForLayoutOrdinal(
  layoutOrdinal: number,
): RiichiDeadWallSlotIndex | null {
  for (const deadWallSlot of Object.values(RiichiDeadWallSlotIndex)) {
    if (getRiichiDeadWallSlotOrdinal(deadWallSlot) === layoutOrdinal) {
      return deadWallSlot;
    }
  }
  return null;
}

export function getRiichiKanDoraIndicatorDeadWallSlot(
  kanCountAfterDeal: number,
): RiichiDeadWallSlotIndex | null {
  const layoutOrdinal = getRiichiKanDoraIndicatorDeadWallIndex(kanCountAfterDeal);
  if (layoutOrdinal < 0) {
    return null;
  }
  return getRiichiDeadWallSlotForLayoutOrdinal(layoutOrdinal);
}

/** Perimeter coordinates for all fourteen dead-wall slots from wall-break geometry (stable for the hand). */
export function getRiichiDeadWallSlotLayoutFromWallBreak(
  wallBreak: WallBreak,
  stacksPerSide: number,
  deadWallTileCount: number = RIICHI_DEAD_WALL_TILE_COUNT,
): readonly DeadWallSlotPhysicalPosition[] {
  const layout: DeadWallSlotPhysicalPosition[] = [];
  for (let layoutOrdinal = 0; layoutOrdinal < deadWallTileCount; layoutOrdinal += 1) {
    layout.push({
      stackIndex: getPerimeterStackIndexForDeadWallLayoutOrdinal(
        layoutOrdinal,
        wallBreak,
        stacksPerSide,
      ),
      positionInStack: getWallTilePositionForDeadWallLayoutOrdinal(layoutOrdinal),
    });
  }
  return layout;
}

export function getDeadWallPhysicalPositionAtLayoutOrdinal(
  layout: readonly DeadWallSlotPhysicalPosition[],
  layoutOrdinal: number,
): DeadWallSlotPhysicalPosition | null {
  const position = layout[layoutOrdinal];
  return position ?? null;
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
