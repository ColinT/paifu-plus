import { describe, expect, it } from 'vitest';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET } from '../src/table-discard-alignment-tuning.js';
import {
  COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION,
  getDiscardColumnPitchWorld,
  getDiscardRowPitchWorld,
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_THICKNESS,
  DISCARD_TILE_WORLD_WIDTH,
  TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT,
  getCompassChamferedCornerWorldXZ,
  getDiscardPondGridColumnRow,
  getDiscardPondAnchorWorldXZ,
  getDiscardTileCenterWorldXZ,
  getDiscardTileTopLeftOffsetFromCenterLocal,
  getDiscardTileTopLeftWorldXZ,
  getDiscardTileYawDegrees,
  getSeatViewBasisXZ,
  rotateYawXZ,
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

describe('getSeatViewBasisXZ', () => {
  it('uses East playerRight plus X and towardCenter minus Z', () => {
    const basis = getSeatViewBasisXZ(0, 3.15);
    expectVecNear(basis.playerRight, { x: 1, z: 0 });
    expectVecNear(basis.towardCenter, { x: 0, z: -1 });
    expectVecNear(basis.towardSeat, { x: 0, z: 1 });
  });

  it('uses South playerRight minus Z', () => {
    const basis = getSeatViewBasisXZ(3.15, 0);
    expectVecNear(basis.playerRight, { x: 0, z: -1 });
    expectVecNear(basis.towardCenter, { x: -1, z: 0 });
  });
});

describe('discard pond anchor and grid', () => {
  const seatIndices = [0, 1, 2, 3] as const;

  for (const seatIndex of seatIndices) {
    const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;

    it(`seat ${seatIndex} anchor matches chamfer plus gap`, () => {
      const cornerSigns = [
        { signX: -1, signZ: 1 },
        { signX: 1, signZ: 1 },
        { signX: 1, signZ: -1 },
        { signX: -1, signZ: -1 },
      ] as const;
      const cornerSign = cornerSigns[seatIndex]!;
      const chamfer = getCompassChamferedCornerWorldXZ(cornerSign.signX, cornerSign.signZ);
      const anchor = getDiscardPondAnchorWorldXZ(seatIndex, seat.x, seat.z);
      expectNear(
        anchor.x,
        chamfer.x + cornerSign.signX * DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET,
      );
      expectNear(
        anchor.z,
        chamfer.z + cornerSign.signZ * DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET,
      );
    });

    it(`seat ${seatIndex} index 1 is one playerRight pitch from index 0`, () => {
      const basis = getSeatViewBasisXZ(seat.x, seat.z);
      const topLeft0 = getDiscardTileTopLeftWorldXZ(seatIndex, 0, seat.x, seat.z);
      const topLeft1 = getDiscardTileTopLeftWorldXZ(seatIndex, 1, seat.x, seat.z);
      const columnPitch = getDiscardColumnPitchWorld();
      expectNear(topLeft1.x - topLeft0.x, basis.playerRight.x * columnPitch);
      expectNear(topLeft1.z - topLeft0.z, basis.playerRight.z * columnPitch);
    });

    it(`seat ${seatIndex} index 6 is one towardSeat pitch from index 0`, () => {
      const basis = getSeatViewBasisXZ(seat.x, seat.z);
      const topLeft0 = getDiscardTileTopLeftWorldXZ(seatIndex, 0, seat.x, seat.z);
      const topLeft6 = getDiscardTileTopLeftWorldXZ(seatIndex, 6, seat.x, seat.z);
      const rowPitch = getDiscardRowPitchWorld();
      expectNear(topLeft6.x - topLeft0.x, basis.towardSeat.x * rowPitch);
      expectNear(topLeft6.z - topLeft0.z, basis.towardSeat.z * rowPitch);
    });
  }
});

describe('getDiscardPondGridColumnRow', () => {
  it('wraps rows 0 and 1 at six tiles per row', () => {
    expect(getDiscardPondGridColumnRow(0)).toEqual({ column: 0, row: 0 });
    expect(getDiscardPondGridColumnRow(5)).toEqual({ column: 5, row: 0 });
    expect(getDiscardPondGridColumnRow(6)).toEqual({ column: 0, row: 1 });
    expect(getDiscardPondGridColumnRow(11)).toEqual({ column: 5, row: 1 });
    expect(getDiscardPondGridColumnRow(12)).toEqual({ column: 0, row: 2 });
    expect(getDiscardPondGridColumnRow(17)).toEqual({ column: 5, row: 2 });
  });

  it('extends the third row horizontally from discard index 18', () => {
    expect(getDiscardPondGridColumnRow(18)).toEqual({ column: 6, row: 2 });
    expect(getDiscardPondGridColumnRow(19)).toEqual({ column: 7, row: 2 });
  });

  it('keeps discard index 18 on row 2 along playerRight', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const basis = getSeatViewBasisXZ(east.x, east.z);
    const topLeft12 = getDiscardTileTopLeftWorldXZ(0, 12, east.x, east.z);
    const topLeft18 = getDiscardTileTopLeftWorldXZ(0, 18, east.x, east.z);
    const columnPitch = getDiscardColumnPitchWorld();
    expectNear(topLeft18.x - topLeft12.x, basis.playerRight.x * columnPitch * 6);
    expectNear(topLeft18.z - topLeft12.z, basis.playerRight.z * columnPitch * 6);
  });
});

describe('East seat reference numbers', () => {
  const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
  const halfExtent = TABLE_COMPASS_WIDGET_WORLD_HALF_EXTENT;
  const chamfer = COMPASS_WIDGET_CORNER_CUT_TEXTURE_FRACTION * (2 * halfExtent);
  const inset = halfExtent - chamfer;

  it('anchor at SW chamfer minus gap in X and plus gap in Z', () => {
    const anchor = getDiscardPondAnchorWorldXZ(0, east.x, east.z);
    expectNear(anchor.x, -inset - DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET);
    expectNear(anchor.z, inset + DEFAULT_DISCARD_POND_GAP_BEYOND_COMPASS_WIDGET);
  });

  it('tile 0 center offset from top-left matches playerRight and towardCenter half extents', () => {
    const topLeft = getDiscardTileTopLeftWorldXZ(0, 0, east.x, east.z);
    const center = getDiscardTileCenterWorldXZ(0, 0, east.x, east.z);
    const halfFootprintWidth = DISCARD_TILE_WORLD_WIDTH * 0.5;
    const halfFootprintDepth = DISCARD_TILE_WORLD_DEPTH * 0.5;
    expectNear(center.x - topLeft.x, halfFootprintWidth);
    expectNear(center.z - topLeft.z, halfFootprintDepth);
  });
});

describe('yaw footprint regression', () => {
  const halfWidth = DISCARD_TILE_WORLD_WIDTH * 0.5;
  const halfDepth = DISCARD_TILE_WORLD_DEPTH * 0.5;
  const localOffset = getDiscardTileTopLeftOffsetFromCenterLocal(halfWidth, halfDepth);

  for (const seatIndex of [0, 1, 2, 3] as const) {
    const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
    it(`seat ${seatIndex} center-to-top-left matches local corner rotated by yaw`, () => {
      const topLeft = getDiscardTileTopLeftWorldXZ(seatIndex, 0, seat.x, seat.z);
      const center = getDiscardTileCenterWorldXZ(seatIndex, 0, seat.x, seat.z);
      const yawDegrees = getDiscardTileYawDegrees(seat.x, seat.z);
      const rotated = rotateYawXZ(localOffset.localX, localOffset.localZ, yawDegrees);
      expectNear(topLeft.x - center.x, rotated.x);
      expectNear(topLeft.z - center.z, rotated.z);
    });
  }
});
