import { describe, expect, it } from 'vitest';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import {
  getWallDrawOrderIndex,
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
  WALL_TILE_LAYER_BOTTOM,
  WALL_TILE_LAYER_TOP,
  WALL_TILE_STACK_LAYER_STEP,
  WALL_TILE_WORLD_DEPTH,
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
    const westCompassSeatIndex = 2;
    const northCompassSeatIndex = 3;
    const southCompassSeatIndex = 1;
    expect(getWallDrawOrderIndex(0, 0, WALL_TILE_LAYER_TOP)).toBe(0);
    expect(getWallDrawOrderIndex(0, 0, WALL_TILE_LAYER_BOTTOM)).toBe(1);
    expect(getWallDrawOrderIndex(0, 1, WALL_TILE_LAYER_TOP)).toBe(2);
    expect(getWallDrawOrderIndex(northCompassSeatIndex, 0, WALL_TILE_LAYER_TOP)).toBe(
      WALL_STACKS_PER_SIDE * WALL_TILES_PER_STACK,
    );
    expect(getWallDrawOrderIndex(westCompassSeatIndex, lastStack, WALL_TILE_LAYER_TOP)).toBe(
      WALL_STACKS_PER_SIDE * 2 * WALL_TILES_PER_STACK,
    );
    expect(getWallDrawOrderIndex(southCompassSeatIndex, 0, WALL_TILE_LAYER_TOP)).toBe(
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

  it('stacks the top tile on the bottom tile', () => {
    expect(getWallTileWorldY(WALL_TILE_LAYER_BOTTOM)).toBeLessThan(
      getWallTileWorldY(WALL_TILE_LAYER_TOP),
    );
    expectNear(
      getWallTileWorldY(WALL_TILE_LAYER_TOP) - getWallTileWorldY(WALL_TILE_LAYER_BOTTOM),
      WALL_TILE_STACK_LAYER_STEP,
      0.001,
    );
  });
});
