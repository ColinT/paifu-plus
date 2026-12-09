import { describe, expect, it } from 'vitest';
import { OriginalSeat, seededRandom } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { rollDice } from '../src/draw-discard/dice-roll.js';
import {
  computeWallBreak,
  getFirstLiveStackPerimeterIndex,
  rotateWallToLiveStart,
  WALL_PERIMETER_ORIGINAL_SEATS,
} from '../src/draw-discard/wall-break.js';

describe('rollDice', () => {
  it('rolls the requested die count with values in 1..6 and sums them', () => {
    const random = seededRandom('dice-seed');
    const roll = rollDice(2, random);
    expect(roll.values).toHaveLength(2);
    for (const value of roll.values) {
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(6);
    }
    expect(roll.total).toBe(roll.values.reduce((sum, value) => sum + value, 0));
  });

  it('is deterministic for a given random stream', () => {
    const first = rollDice(2, seededRandom('same-seed'));
    const second = rollDice(2, seededRandom('same-seed'));
    expect(second).toEqual(first);
  });
});

describe('computeWallBreak', () => {
  it("breaks the dealer's own wall when the dice total is 1", () => {
    const wallBreak = computeWallBreak(OriginalSeat.East, 1, 17);
    expect(wallBreak.brokenOriginalSeat).toBe(OriginalSeat.East);
    expect(wallBreak.stackIndexFromPlayerRight).toBe(0);
  });

  it('counts around the perimeter order (East, North, West, South) from the dealer', () => {
    // Dealer East, total 18: 17 stacks lands back at East (count 17), total 18 moves to North.
    const wallBreak = computeWallBreak(OriginalSeat.East, 18, 17);
    expect(wallBreak.brokenOriginalSeat).toBe(OriginalSeat.North);
    expect(wallBreak.stackIndexFromPlayerRight).toBe(0);
  });

  it('wraps the seat count using the perimeter order', () => {
    const wallBreak = computeWallBreak(OriginalSeat.South, 2, 17);
    const southPerimeterIndex = WALL_PERIMETER_ORIGINAL_SEATS.indexOf(OriginalSeat.South);
    const expectedSeat =
      WALL_PERIMETER_ORIGINAL_SEATS[
        (southPerimeterIndex + 1) % WALL_PERIMETER_ORIGINAL_SEATS.length
      ];
    expect(wallBreak.brokenOriginalSeat).toBe(expectedSeat);
  });
});

describe('getFirstLiveStackPerimeterIndex', () => {
  it('is the stack right after the break, on the same wall', () => {
    const wallBreak = computeWallBreak(OriginalSeat.East, 5, 17);
    expect(getFirstLiveStackPerimeterIndex(wallBreak, 17)).toBe(5);
  });

  it('wraps into the next wall in perimeter order when the break is the last stack', () => {
    const wallBreak = computeWallBreak(OriginalSeat.East, 17, 17);
    expect(wallBreak.stackIndexFromPlayerRight).toBe(16);
    expect(getFirstLiveStackPerimeterIndex(wallBreak, 17)).toBe(17);
  });

  it('wraps all the way back to East when the break is the last stack of South', () => {
    // South is perimeter index 3 (last); its last stack is perimeter stack 4*17-1=67; live wraps to 0.
    const wallBreak = { brokenOriginalSeat: OriginalSeat.South, stackIndexFromPlayerRight: 16 };
    expect(getFirstLiveStackPerimeterIndex(wallBreak, 17)).toBe(0);
  });
});

describe('rotateWallToLiveStart', () => {
  it('rotates a canonical wall so drawing starts right after the break', () => {
    const canonicalWall = Array.from(
      { length: 8 },
      (_, index) => `tile-${index}` as unknown as TileId,
    );
    const wallBreak = computeWallBreak(OriginalSeat.East, 1, 1);
    // stacksPerSide=1, tiles per stack=2: East's only stack is the break, live starts at North (index 2).
    const rotated = rotateWallToLiveStart(canonicalWall, wallBreak, 1);
    expect(rotated[0]).toBe(canonicalWall[2]);
    expect(rotated).toHaveLength(canonicalWall.length);
    // Rotation is a permutation, not a loss of tiles.
    expect([...rotated].sort()).toEqual([...canonicalWall].sort());
  });
});
