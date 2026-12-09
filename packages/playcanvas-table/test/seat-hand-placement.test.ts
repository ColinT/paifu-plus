import { Quat, Vec3 } from 'playcanvas';
import { describe, expect, it } from 'vitest';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { getDiscardPondTileFeltLocalY } from '../src/discard-pond-placement.js';
import { TABLE_FELT_TOP_Y } from '../src/tile-dimensions.js';
import {
  getSeatHandTileCenterWorldXZ,
  getSeatHandTileFeltLocalY,
  getSeatHandTileLocalPosition,
  getSeatHandTileLowestLocalYAfterRotation,
  getSeatHandTileQuaternionForSeat,
} from '../src/seat-hand-placement.js';
import { WALL_INNER_FACE_FROM_ORIGIN } from '../src/wall-placement.js';
import {
  replaceTableSeatHandTuningForTest,
  TableSeatHandSeatTuningKey,
  createDefaultTableSeatHandTuning,
} from '../src/table-seat-hand-tuning.js';

describe('seat hand placement', () => {
  it('faces the tile top toward the seat (outward from the table)', () => {
    for (let seatIndex = 0; seatIndex < COMPASS_SEAT_WORLD_POSITIONS.length; seatIndex += 1) {
      const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
      const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
      const rotation = getSeatHandTileQuaternionForSeat(seat, seatIndex);
      const faceNormal = new Vec3();
      rotation.transformVector(Vec3.UP, faceNormal);
      const planarLength = Math.hypot(faceNormal.x, faceNormal.z);
      expect(planarLength).toBeGreaterThan(0.5);
      const alignment =
        (faceNormal.x / planarLength) * basis.towardSeat.x +
        (faceNormal.z / planarLength) * basis.towardSeat.z;
      expect(alignment).toBeGreaterThan(0.9);
    }
  });

  it('rests the lowest mesh point on the felt for each compass seat orientation', () => {
    for (let seatIndex = 0; seatIndex < COMPASS_SEAT_WORLD_POSITIONS.length; seatIndex += 1) {
      const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
      const feltLocalY = getSeatHandTileFeltLocalY(seat, seatIndex);
      const rotation = getSeatHandTileQuaternionForSeat(seat, seatIndex);
      const lowestLocalY = getSeatHandTileLowestLocalYAfterRotation(rotation);
      const expectedFeltLocalY = getDiscardPondTileFeltLocalY(seat.y);
      expect(feltLocalY + lowestLocalY).toBeCloseTo(expectedFeltLocalY, 5);
      const localPosition = getSeatHandTileLocalPosition(seat, seatIndex, 0, 13, true, 14, 14);
      const worldFootY = seat.y + localPosition.y + lowestLocalY;
      expect(worldFootY).toBeGreaterThanOrEqual(TABLE_FELT_TOP_Y - 1e-4);
    }
  });

  it('anchors the hand row at the compass seat, not at the table center', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const center = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 0, 13, true, 14, 14);
    const distanceFromSeat = Math.hypot(center.x - east.x, center.z - east.z);
    expect(distanceFromSeat).toBeGreaterThan(0.2);
    expect(Math.hypot(center.x, center.z)).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN + 0.5);
  });

  it('applies per-seat vertical offset on the felt', () => {
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const before = getSeatHandTileFeltLocalY(east, 0);
    const raised = createDefaultTableSeatHandTuning();
    const seatPlacementByCompassIndex = raised.seatPlacementByCompassIndex.map(
      (placement, index) =>
        index === 0
          ? { ...placement, [TableSeatHandSeatTuningKey.FeltLocalYOffset]: 0.05 }
          : { ...placement },
    );
    replaceTableSeatHandTuningForTest({
      ...raised,
      seatPlacementByCompassIndex,
    });
    const after = getSeatHandTileFeltLocalY(east, 0);
    expect(after - before).toBeCloseTo(0.05, 5);
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
  });

  it('applies per-seat along-player-right tuning to world placement', () => {
    const defaults = createDefaultTableSeatHandTuning();
    replaceTableSeatHandTuningForTest(defaults);
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const before = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 0, 13, true, 14, 14);
    const shiftedSeatPlacementByCompassIndex = defaults.seatPlacementByCompassIndex.map(
      (placement, index) =>
        index === 0
          ? { ...placement, [TableSeatHandSeatTuningKey.AlongPlayerRight]: 0.25 }
          : { ...placement },
    );
    replaceTableSeatHandTuningForTest({
      ...defaults,
      seatPlacementByCompassIndex: shiftedSeatPlacementByCompassIndex,
    });
    const after = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 0, 13, true, 14, 14);
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(0.1);
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
  });

  it('keeps the player-left tile fixed when the concealed count shrinks', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const fullHandLeft = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 13, 14, true, 14, 14);
    const shorterHandLeft = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 9, 10, true, 14, 14);
    expect(shorterHandLeft.x).toBeCloseTo(fullHandLeft.x, 5);
    expect(shorterHandLeft.z).toBeCloseTo(fullHandLeft.z, 5);
  });

  it('keeps each seat hand outside the wall ring', () => {
    for (let seatIndex = 0; seatIndex < COMPASS_SEAT_WORLD_POSITIONS.length; seatIndex += 1) {
      const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
      const center = getSeatHandTileCenterWorldXZ(seat.x, seat.z, seatIndex, 0, 13, true, 14, 14);
      const radiusFromOrigin = Math.hypot(center.x, center.z);
      expect(radiusFromOrigin).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN + 0.4);
    }
  });
});
