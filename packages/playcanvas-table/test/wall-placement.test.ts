import { describe, expect, it } from 'vitest';
import { OriginalSeat, WallTileStackPosition } from '@paifu/game-protocol';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import {
  getPerimeterStackIndexForWallSideStack,
  getWallBreakRotationOffset,
  getWallDrawOrderIndex,
  getWallOriginalSeatAndStackIndexForPerimeterStack,
  getWallSlotDrawOrderIndexFromBreak,
  getWallStackCenterWorldXZ,
  getWallStackPitchWorld,
  getWallTileWorldY,
  isWallSlotRemaining,
  WALL_CENTERLINE_FROM_ORIGIN,
  WALL_INNER_FACE_FROM_ORIGIN,
  WALL_SIDE_COUNT,
  WALL_SLOT_COUNT,
  WALL_STACKS_PER_SIDE,
  WALL_TILES_PER_STACK,
  WALL_TILE_STACK_LAYER_STEP,
  WALL_TILE_WORLD_DEPTH,
  WallTileLayer,
} from '../src/wall-placement.js';

const EPSILON = 1e-5;

function expectNear(actual: number, expected: number, epsilon = EPSILON): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(epsilon);
}

describe('wall placement', () => {
  it('uses 4 sides of 17 stacks of 2 (136 tiles)', () => {
    expect(WALL_SIDE_COUNT).toBe(4);
    expect(WALL_STACKS_PER_SIDE).toBe(17);
    expect(WALL_SLOT_COUNT).toBe(136);
  });

  it('places the East wall on +Z at the inner-face centerline', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const center = getWallStackCenterWorldXZ(8, east.x, east.z);
    expectNear(center.z, WALL_CENTERLINE_FROM_ORIGIN);
    expectNear(center.x, 0);
    expect(WALL_CENTERLINE_FROM_ORIGIN).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN);
    expectNear(
      WALL_CENTERLINE_FROM_ORIGIN,
      WALL_INNER_FACE_FROM_ORIGIN + WALL_TILE_WORLD_DEPTH * 0.5,
    );
  });

  it('places the South wall on +X', () => {
    const south = COMPASS_SEAT_WORLD_POSITIONS[1]!;
    const center = getWallStackCenterWorldXZ(8, south.x, south.z);
    expectNear(center.x, WALL_CENTERLINE_FROM_ORIGIN);
    expectNear(center.z, 0);
  });

  it('puts West stack 0 at playerRight (−X) toward North and stack 1 farther along the wall', () => {
    const west = COMPASS_SEAT_WORLD_POSITIONS[2]!;
    const basis = getTableSeatViewBasisXZ(west.x, west.z);
    const northwestCorner = getWallStackCenterWorldXZ(0, west.x, west.z);
    const nextAlongWall = getWallStackCenterWorldXZ(1, west.x, west.z);
    const pitch = getWallStackPitchWorld();
    expect(northwestCorner.x).toBeLessThan(nextAlongWall.x);
    expectNear(northwestCorner.x - nextAlongWall.x, basis.playerRight.x * pitch);
    expectNear(northwestCorner.z - nextAlongWall.z, basis.playerRight.z * pitch);
  });

  it('puts East stack 0 at playerRight (+X) and higher indices toward playerLeft', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const basis = getTableSeatViewBasisXZ(east.x, east.z);
    const liveEnd = getWallStackCenterWorldXZ(0, east.x, east.z);
    const nextAlongWall = getWallStackCenterWorldXZ(1, east.x, east.z);
    const pitch = getWallStackPitchWorld();
    expect(liveEnd.x).toBeGreaterThan(nextAlongWall.x);
    expectNear(liveEnd.x - nextAlongWall.x, basis.playerRight.x * pitch);
    expectNear(liveEnd.z - nextAlongWall.z, basis.playerRight.z * pitch);
  });

  it('draws East stack 0 top then East → North → West → South', () => {
    const lastStack = WALL_STACKS_PER_SIDE - 1;
    expect(getWallDrawOrderIndex(OriginalSeat.East, 0, WallTileLayer.Top)).toBe(0);
    expect(getWallDrawOrderIndex(OriginalSeat.East, 0, WallTileLayer.Bottom)).toBe(1);
    expect(getWallDrawOrderIndex(OriginalSeat.East, 1, WallTileLayer.Top)).toBe(2);
    expect(getWallDrawOrderIndex(OriginalSeat.North, 0, WallTileLayer.Top)).toBe(
      WALL_STACKS_PER_SIDE * WALL_TILES_PER_STACK,
    );
    expect(getWallDrawOrderIndex(OriginalSeat.West, 0, WallTileLayer.Top)).toBe(
      WALL_STACKS_PER_SIDE * 2 * WALL_TILES_PER_STACK,
    );
    expect(getWallDrawOrderIndex(OriginalSeat.South, 0, WallTileLayer.Top)).toBe(
      WALL_STACKS_PER_SIDE * 3 * WALL_TILES_PER_STACK,
    );
  });

  it('hides slots from the live end as tiles are drawn from the live wall this hand', () => {
    expect(isWallSlotRemaining(0, 0)).toBe(true);
    expect(isWallSlotRemaining(WALL_SLOT_COUNT - 1, 0)).toBe(true);
    expect(isWallSlotRemaining(0, 1)).toBe(false);
    expect(isWallSlotRemaining(1, 1)).toBe(true);
    expect(isWallSlotRemaining(1, 2)).toBe(false);
    expect(isWallSlotRemaining(52, 53)).toBe(false);
    expect(isWallSlotRemaining(53, 53)).toBe(true);
  });

  it('rotates draw order so the wall break becomes the new live end', () => {
    // Break on East stack 0: live wall starts at East stack 1 top (canonical index 2).
    const rotationOffset = getWallBreakRotationOffset(OriginalSeat.East, 0);
    expect(rotationOffset).toBe(2);
    expect(getWallSlotDrawOrderIndexFromBreak(2, rotationOffset)).toBe(0);
    expect(getWallSlotDrawOrderIndexFromBreak(3, rotationOffset)).toBe(1);
    // East stack 0 (the broken stack) wraps to the very end of the draw order.
    expect(getWallSlotDrawOrderIndexFromBreak(0, rotationOffset)).toBe(WALL_SLOT_COUNT - 2);
    expect(getWallSlotDrawOrderIndexFromBreak(1, rotationOffset)).toBe(WALL_SLOT_COUNT - 1);
  });

  it('wraps the break rotation at the end of the perimeter back to East', () => {
    const lastStack = WALL_STACKS_PER_SIDE - 1;
    const rotationOffset = getWallBreakRotationOffset(OriginalSeat.South, lastStack);
    expect(rotationOffset).toBe(0);
    expect(getWallSlotDrawOrderIndexFromBreak(0, rotationOffset)).toBe(0);
  });

  it('stacks the top tile on the bottom tile', () => {
    expect(getWallTileWorldY(WallTileLayer.Bottom)).toBeLessThan(
      getWallTileWorldY(WallTileLayer.Top),
    );
    expectNear(
      getWallTileWorldY(WallTileLayer.Top) - getWallTileWorldY(WallTileLayer.Bottom),
      WALL_TILE_STACK_LAYER_STEP,
      0.001,
    );
  });

  it('round-trips perimeter stack index with wall side + stack along side', () => {
    const perimeterStackIndex = getPerimeterStackIndexForWallSideStack(OriginalSeat.North, 12);
    const decoded = getWallOriginalSeatAndStackIndexForPerimeterStack(perimeterStackIndex);
    expect(decoded.wallOriginalSeat).toBe(OriginalSeat.North);
    expect(decoded.stackIndexAlongSide).toBe(12);
  });
});
