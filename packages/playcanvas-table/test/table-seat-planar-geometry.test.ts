import { describe, expect, it } from 'vitest';
import { ORIGINAL_SEATS_COMPASS_ORDER } from '@paifu/game-protocol';
import { getCompassSeatWorldPosition } from '../src/table-world-layout.js';
import {
  getTableSeatViewBasisXZ,
  getTableSeatYawDegreesFacingOrigin,
  rotatePlanarXzByYawDegrees,
} from '../src/table-seat-planar-geometry.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_WIDTH,
  getDiscardTileTopLeftOffsetFromCenterLocal,
  getDiscardTileCenterWorldXZ,
  getDiscardTileTopLeftWorldXZ,
} from '../src/discard-pond-placement.js';

const EPSILON = 1e-5;

function expectNear(actual: number, expected: number, epsilon = EPSILON): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(epsilon);
}

function expectVecNear(
  actual: { readonly x: number; readonly z: number },
  expected: { readonly x: number; readonly z: number },
  epsilon = EPSILON,
): void {
  expectNear(actual.x, expected.x, epsilon);
  expectNear(actual.z, expected.z, epsilon);
}

describe('getTableSeatViewBasisXZ', () => {
  it('uses East playerRight plus X and towardCenter minus Z', () => {
    const basis = getTableSeatViewBasisXZ(0, 3.15);
    expectVecNear(basis.playerRight, { x: 1, z: 0 });
    expectVecNear(basis.towardCenter, { x: 0, z: -1 });
    expectVecNear(basis.towardSeat, { x: 0, z: 1 });
  });

  it('uses South playerRight minus Z', () => {
    const basis = getTableSeatViewBasisXZ(3.15, 0);
    expectVecNear(basis.playerRight, { x: 0, z: -1 });
    expectVecNear(basis.towardCenter, { x: -1, z: 0 });
  });
});

describe('rotatePlanarXzByYawDegrees', () => {
  const halfWidth = DISCARD_TILE_WORLD_WIDTH * 0.5;
  const halfDepth = DISCARD_TILE_WORLD_DEPTH * 0.5;
  const localOffset = getDiscardTileTopLeftOffsetFromCenterLocal(halfWidth, halfDepth);
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    it(`seat ${originalSeat} center-to-top-left matches local corner rotated by yaw`, () => {
      const seat = getCompassSeatWorldPosition(originalSeat);
      const topLeft = getDiscardTileTopLeftWorldXZ(originalSeat, 0, seat.x, seat.z);
      const center = getDiscardTileCenterWorldXZ(originalSeat, 0, seat.x, seat.z);
      const yawDegrees = getTableSeatYawDegreesFacingOrigin(seat.x, seat.z);
      const rotated = rotatePlanarXzByYawDegrees(
        localOffset.localX,
        localOffset.localZ,
        yawDegrees,
      );
      expectNear(topLeft.x - center.x, rotated.x);
      expectNear(topLeft.z - center.z, rotated.z);
    });
  }
});
