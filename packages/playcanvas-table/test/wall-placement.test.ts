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

  it('steps East stacks along playerRight (+X)', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const basis = getTableSeatViewBasisXZ(east.x, east.z);
    const first = getWallStackCenterWorldXZ(0, east.x, east.z);
    const second = getWallStackCenterWorldXZ(1, east.x, east.z);
    const pitch = getWallStackPitchWorld();
    expectNear(second.x - first.x, basis.playerRight.x * pitch);
    expectNear(second.z - first.z, basis.playerRight.z * pitch);
    expect(first.x).toBeLessThan(second.x);
  });

  it('draws clockwise from East stack 16 top (live end at dealer right)', () => {
    const lastEastStack = WALL_STACKS_PER_SIDE - 1;
    expect(getWallDrawOrderIndex(0, lastEastStack, WALL_TILE_LAYER_TOP)).toBe(0);
    expect(getWallDrawOrderIndex(0, lastEastStack, WALL_TILE_LAYER_BOTTOM)).toBe(1);
    expect(getWallDrawOrderIndex(0, lastEastStack - 1, WALL_TILE_LAYER_TOP)).toBe(2);
    expect(getWallDrawOrderIndex(0, 0, WALL_TILE_LAYER_TOP)).toBe(
      (WALL_STACKS_PER_SIDE - 1) * WALL_TILES_PER_STACK,
    );
    expect(getWallDrawOrderIndex(1, 0, WALL_TILE_LAYER_TOP)).toBe(WALL_STACKS_PER_SIDE * 2);
    expect(getWallDrawOrderIndex(2, lastEastStack, WALL_TILE_LAYER_TOP)).toBe(
      WALL_STACKS_PER_SIDE * 4,
    );
  });

  it('hides drawn tiles from the live end as remaining shrinks', () => {
    expect(isWallSlotRemaining(0, WALL_SLOT_COUNT)).toBe(true);
    expect(isWallSlotRemaining(WALL_SLOT_COUNT - 1, WALL_SLOT_COUNT)).toBe(true);
    expect(isWallSlotRemaining(0, 0)).toBe(false);
    expect(isWallSlotRemaining(WALL_SLOT_COUNT - 1, 1)).toBe(true);
    expect(isWallSlotRemaining(WALL_SLOT_COUNT - 2, 1)).toBe(false);
    const tilesDrawnFor83Remaining = WALL_SLOT_COUNT - 83;
    expect(isWallSlotRemaining(tilesDrawnFor83Remaining - 1, 83)).toBe(false);
    expect(isWallSlotRemaining(tilesDrawnFor83Remaining, 83)).toBe(true);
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
