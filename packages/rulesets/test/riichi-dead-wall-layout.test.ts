import { describe, expect, it } from 'vitest';
import { OriginalSeat, WallTilePosition, type WallBreak } from '@paifu/riichi-core';
import {
  getBrokenWallStackPerimeterIndex,
  WALL_TILES_PER_STACK,
} from '../src/draw-discard/wall-break.js';
import {
  getRiichiRulesetSpecialWallSlotsFromWallBreak,
  getWallStackTilePositionForRiichiDeadWallSlot,
  RiichiDeadWallSlotIndex,
} from '../src/draw-discard/riichi-dead-wall-layout.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';

describe('riichi dead wall perimeter layout from wall break', () => {
  const stacksPerSide =
    drawDiscardDemoRuleset.tileset.wallTileIds.length / (4 * WALL_TILES_PER_STACK);
  const totalStacks = stacksPerSide * 4;

  it('places rinshan and dora stacks at break, break−1, break−2, break−3', () => {
    const wallBreak: WallBreak = {
      brokenOriginalSeat: OriginalSeat.East,
      stackIndexFromPlayerRight: 8,
    };
    const wallBreakStack = getBrokenWallStackPerimeterIndex(wallBreak, stacksPerSide);
    expect(wallBreakStack).toBe(8);

    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.Rinshan0,
        wallBreak,
        stacksPerSide,
      ).stackIndex,
    ).toBe((wallBreakStack + totalStacks) % totalStacks);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.Rinshan1,
        wallBreak,
        stacksPerSide,
      ).stackIndex,
    ).toBe((wallBreakStack + totalStacks) % totalStacks);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.Rinshan2,
        wallBreak,
        stacksPerSide,
      ).stackIndex,
    ).toBe((wallBreakStack - 1 + totalStacks) % totalStacks);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.Rinshan3,
        wallBreak,
        stacksPerSide,
      ).stackIndex,
    ).toBe((wallBreakStack - 1 + totalStacks) % totalStacks);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.FirstDoraIndicator,
        wallBreak,
        stacksPerSide,
      ).stackIndex,
    ).toBe((wallBreakStack - 2 + totalStacks) % totalStacks);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.SecondDoraIndicator,
        wallBreak,
        stacksPerSide,
      ).stackIndex,
    ).toBe((wallBreakStack - 3 + totalStacks) % totalStacks);
  });

  it('assigns top then bottom within each stack', () => {
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.Rinshan0,
        { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
        stacksPerSide,
      ).positionInStack,
    ).toBe(WallTilePosition.Top);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.Rinshan1,
        { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
        stacksPerSide,
      ).positionInStack,
    ).toBe(WallTilePosition.Bottom);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.FirstDoraIndicator,
        { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
        stacksPerSide,
      ).positionInStack,
    ).toBe(WallTilePosition.Top);
    expect(
      getWallStackTilePositionForRiichiDeadWallSlot(
        RiichiDeadWallSlotIndex.FirstUraIndicator,
        { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
        stacksPerSide,
      ).positionInStack,
    ).toBe(WallTilePosition.Bottom);
  });

  it('builds fourteen frozen special wall slots from wall break', () => {
    const wallBreak = { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 };
    const slots = getRiichiRulesetSpecialWallSlotsFromWallBreak(wallBreak, stacksPerSide);
    expect(Object.keys(slots)).toHaveLength(14);
    expect(slots[RiichiDeadWallSlotIndex.Rinshan0]!.stackIndex).toBe(
      getBrokenWallStackPerimeterIndex(wallBreak, stacksPerSide),
    );
  });
});
