import {
  RIICHI_DEAD_WALL_TILE_COUNT,
  WallTilePosition,
  getWallTileAtPerimeterStack,
  type RulesetSpecialWallSlots,
  type Wall,
  type WallBreak,
  type WallStackTilePosition,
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

/** Dead-wall slots in perimeter layout order from the live-wall side (fourteen tiles). */
export const RIICHI_DEAD_WALL_SLOTS_FROM_LIVE_WALL_SIDE: readonly RiichiDeadWallSlotIndex[] = [
  RiichiDeadWallSlotIndex.Rinshan0,
  RiichiDeadWallSlotIndex.Rinshan1,
  RiichiDeadWallSlotIndex.Rinshan2,
  RiichiDeadWallSlotIndex.Rinshan3,
  RiichiDeadWallSlotIndex.FirstDoraIndicator,
  RiichiDeadWallSlotIndex.FirstUraIndicator,
  RiichiDeadWallSlotIndex.SecondDoraIndicator,
  RiichiDeadWallSlotIndex.SecondUraIndicator,
  RiichiDeadWallSlotIndex.ThirdDoraIndicator,
  RiichiDeadWallSlotIndex.ThirdUraIndicator,
  RiichiDeadWallSlotIndex.FourthDoraIndicator,
  RiichiDeadWallSlotIndex.FourthUraIndicator,
  RiichiDeadWallSlotIndex.Reserve0,
  RiichiDeadWallSlotIndex.Reserve1,
];

const KAN_DORA_INDICATOR_WALL_SLOTS_AFTER_DEAL: readonly RiichiDeadWallSlotIndex[] = [
  RiichiDeadWallSlotIndex.SecondDoraIndicator,
  RiichiDeadWallSlotIndex.ThirdDoraIndicator,
  RiichiDeadWallSlotIndex.FourthDoraIndicator,
];

const KAN_URA_INDICATOR_WALL_SLOTS_AFTER_DEAL: readonly RiichiDeadWallSlotIndex[] = [
  RiichiDeadWallSlotIndex.SecondUraIndicator,
  RiichiDeadWallSlotIndex.ThirdUraIndicator,
  RiichiDeadWallSlotIndex.FourthUraIndicator,
];

/** Yonma: initial dora stack is two stacks before the wall-break stack on the perimeter ring. */
export const YONMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK = 2;

/** Sanma (not implemented): four stacks before the wall-break stack. */
export const SANMA_INITIAL_DORA_STACK_OFFSET_BEFORE_WALL_BREAK = 4;

export function getTotalPerimeterStackCount(stacksPerSide: number): number {
  return stacksPerSide * WALL_PERIMETER_ORIGINAL_SEATS.length;
}

function getLayoutStepIndexForRiichiDeadWallSlot(deadWallSlot: RiichiDeadWallSlotIndex): number {
  const layoutStepIndex = RIICHI_DEAD_WALL_SLOTS_FROM_LIVE_WALL_SIDE.indexOf(deadWallSlot);
  if (layoutStepIndex < 0) {
    throw new Error(`unknown riichi dead-wall slot ${deadWallSlot}`);
  }
  return layoutStepIndex;
}

/**
 * Flat perimeter stack for a dead-wall slot: wall-break stack, then break−1, break−2, …
 * (pairs of top/bottom share one stack).
 */
function getPerimeterStackIndexForRiichiDeadWallSlot(
  deadWallSlot: RiichiDeadWallSlotIndex,
  wallBreak: WallBreak,
  stacksPerSide: number,
): number {
  const layoutStepIndex = getLayoutStepIndexForRiichiDeadWallSlot(deadWallSlot);
  if (layoutStepIndex >= RIICHI_DEAD_WALL_TILE_COUNT) {
    throw new Error(`riichi dead-wall slot ${deadWallSlot} is out of range`);
  }
  const totalStacks = getTotalPerimeterStackCount(stacksPerSide);
  const wallBreakStack = getBrokenWallStackPerimeterIndex(wallBreak, stacksPerSide);
  const stackOffsetFromWallBreak = Math.floor(layoutStepIndex / 2);
  return (wallBreakStack - stackOffsetFromWallBreak + totalStacks) % totalStacks;
}

function getWallTilePositionForRiichiDeadWallSlot(
  deadWallSlot: RiichiDeadWallSlotIndex,
): WallTilePosition {
  const layoutStepIndex = getLayoutStepIndexForRiichiDeadWallSlot(deadWallSlot);
  return layoutStepIndex % 2 === 0 ? WallTilePosition.Top : WallTilePosition.Bottom;
}

export function getWallStackTilePositionForRiichiDeadWallSlot(
  deadWallSlot: RiichiDeadWallSlotIndex,
  wallBreak: WallBreak,
  stacksPerSide: number,
): WallStackTilePosition {
  return {
    stackIndex: getPerimeterStackIndexForRiichiDeadWallSlot(deadWallSlot, wallBreak, stacksPerSide),
    positionInStack: getWallTilePositionForRiichiDeadWallSlot(deadWallSlot),
  };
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

/** Kan-dora indicator stack position after `kanCountAfterDeal` kans (1 = first kan after deal). */
export function getKanDoraIndicatorWallStackPosition(
  rulesetSpecialWallSlots: RulesetSpecialWallSlots,
  kanCountAfterDeal: number,
): WallStackTilePosition | null {
  if (kanCountAfterDeal <= 0) {
    return null;
  }
  const slotKey = KAN_DORA_INDICATOR_WALL_SLOTS_AFTER_DEAL[kanCountAfterDeal - 1];
  if (slotKey === undefined) {
    return null;
  }
  return rulesetSpecialWallSlots[slotKey] ?? null;
}

/** Kan-ura indicator stack position after `kanCountAfterDeal` kans (1 = first kan after deal). */
export function getKanUraIndicatorWallStackPosition(
  rulesetSpecialWallSlots: RulesetSpecialWallSlots,
  kanCountAfterDeal: number,
): WallStackTilePosition | null {
  if (kanCountAfterDeal <= 0) {
    return null;
  }
  const slotKey = KAN_URA_INDICATOR_WALL_SLOTS_AFTER_DEAL[kanCountAfterDeal - 1];
  if (slotKey === undefined) {
    return null;
  }
  return rulesetSpecialWallSlots[slotKey] ?? null;
}

export function getRulesetSpecialWallSlotPosition(
  rulesetSpecialWallSlots: RulesetSpecialWallSlots,
  slotKey: RiichiDeadWallSlotIndex,
): WallStackTilePosition | undefined {
  return rulesetSpecialWallSlots[slotKey];
}

/** Perimeter coordinates for riichi dead-wall slots from wall-break geometry (stable for the hand). */
export function getRiichiRulesetSpecialWallSlotsFromWallBreak(
  wallBreak: WallBreak,
  stacksPerSide: number,
): RulesetSpecialWallSlots {
  const slots: Record<string, WallStackTilePosition> = {};
  for (const deadWallSlot of RIICHI_DEAD_WALL_SLOTS_FROM_LIVE_WALL_SIDE) {
    slots[deadWallSlot] = getWallStackTilePositionForRiichiDeadWallSlot(
      deadWallSlot,
      wallBreak,
      stacksPerSide,
    );
  }
  return slots;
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
