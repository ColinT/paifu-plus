import { describe, expect, it } from 'vitest';
import { OriginalSeat, WallTilePosition } from '@paifu/riichi-core';
import {
  getBrokenWallStackPerimeterIndex,
  WALL_TILES_PER_STACK,
} from '../src/draw-discard/wall-break.js';
import {
  getPerimeterStackIndexForDeadWallLayoutOrdinal,
  getRiichiDeadWallSlotLayoutFromWallBreak,
  getWallTilePositionForDeadWallLayoutOrdinal,
  RiichiDeadWallSlotIndex,
  getRiichiDeadWallSlotOrdinal,
} from '../src/draw-discard/riichi-dead-wall-layout.js';
import { SMOKE_EAST_ANKAN_WALL_BREAK } from '../src/draw-discard/smoke-east-ankan-deal.js';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';

describe('riichi dead wall perimeter layout from wall break', () => {
  const stacksPerSide =
    drawDiscardDemoRuleset.tileset.wallTileIds.length / (4 * WALL_TILES_PER_STACK);
  const totalStacks = stacksPerSide * 4;

  it('places rinshan and dora stacks at break, break−1, break−2, break−3', () => {
    const wallBreak = SMOKE_EAST_ANKAN_WALL_BREAK;
    const wallBreakStack = getBrokenWallStackPerimeterIndex(wallBreak, stacksPerSide);
    expect(wallBreakStack).toBe(8);

    expect(getPerimeterStackIndexForDeadWallLayoutOrdinal(0, wallBreak, stacksPerSide)).toBe(
      (wallBreakStack + totalStacks) % totalStacks,
    );
    expect(getPerimeterStackIndexForDeadWallLayoutOrdinal(1, wallBreak, stacksPerSide)).toBe(
      (wallBreakStack + totalStacks) % totalStacks,
    );
    expect(getPerimeterStackIndexForDeadWallLayoutOrdinal(2, wallBreak, stacksPerSide)).toBe(
      (wallBreakStack - 1 + totalStacks) % totalStacks,
    );
    expect(getPerimeterStackIndexForDeadWallLayoutOrdinal(3, wallBreak, stacksPerSide)).toBe(
      (wallBreakStack - 1 + totalStacks) % totalStacks,
    );
    expect(
      getPerimeterStackIndexForDeadWallLayoutOrdinal(
        getRiichiDeadWallSlotOrdinal(RiichiDeadWallSlotIndex.FirstDoraIndicator),
        wallBreak,
        stacksPerSide,
      ),
    ).toBe((wallBreakStack - 2 + totalStacks) % totalStacks);
    expect(
      getPerimeterStackIndexForDeadWallLayoutOrdinal(
        getRiichiDeadWallSlotOrdinal(RiichiDeadWallSlotIndex.SecondDoraIndicator),
        wallBreak,
        stacksPerSide,
      ),
    ).toBe((wallBreakStack - 3 + totalStacks) % totalStacks);
  });

  it('assigns top then bottom within each stack', () => {
    expect(getWallTilePositionForDeadWallLayoutOrdinal(0)).toBe(WallTilePosition.Top);
    expect(getWallTilePositionForDeadWallLayoutOrdinal(1)).toBe(WallTilePosition.Bottom);
    expect(getWallTilePositionForDeadWallLayoutOrdinal(4)).toBe(WallTilePosition.Top);
    expect(getWallTilePositionForDeadWallLayoutOrdinal(5)).toBe(WallTilePosition.Bottom);
  });

  it('builds fourteen frozen slots from wall break', () => {
    const layout = getRiichiDeadWallSlotLayoutFromWallBreak(
      { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
      stacksPerSide,
    );
    expect(layout).toHaveLength(14);
    expect(layout[0]!.stackIndex).toBe(
      getBrokenWallStackPerimeterIndex(
        { brokenOriginalSeat: OriginalSeat.East, stackIndexFromPlayerRight: 0 },
        stacksPerSide,
      ),
    );
  });
});
