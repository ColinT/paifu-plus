import { Quat, Vec3 } from 'playcanvas';
import { describe, expect, it } from 'vitest';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from '@paifu/game-protocol';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import { getCompassSeatWorldPosition } from '../src/table-world-layout.js';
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
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const seat = getCompassSeatWorldPosition(originalSeat);
      const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
      const rotation = getSeatHandTileQuaternionForSeat(seat, originalSeat);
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
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const seat = getCompassSeatWorldPosition(originalSeat);
      const feltLocalY = getSeatHandTileFeltLocalY(seat, originalSeat);
      const rotation = getSeatHandTileQuaternionForSeat(seat, originalSeat);
      const lowestLocalY = getSeatHandTileLowestLocalYAfterRotation(rotation);
      const expectedFeltLocalY = getDiscardPondTileFeltLocalY(seat.y);
      expect(feltLocalY + lowestLocalY).toBeCloseTo(expectedFeltLocalY, 5);
      const localPosition = getSeatHandTileLocalPosition(seat, originalSeat, 0, 13, true, 14);
      const worldFootY = seat.y + localPosition.y + lowestLocalY;
      expect(worldFootY).toBeGreaterThanOrEqual(TABLE_FELT_TOP_Y - 1e-4);
    }
  });

  it('anchors the hand row at the compass seat, not at the table center', () => {
    const east = getCompassSeatWorldPosition(OriginalSeat.East);
    const center = getSeatHandTileCenterWorldXZ(east.x, east.z, OriginalSeat.East, 0, 13, true, 14);
    const distanceFromSeat = Math.hypot(center.x - east.x, center.z - east.z);
    expect(distanceFromSeat).toBeGreaterThan(0.2);
    expect(Math.hypot(center.x, center.z)).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN + 0.5);
  });

  it('applies per-seat vertical offset on the felt', () => {
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
    const east = getCompassSeatWorldPosition(OriginalSeat.East);
    const before = getSeatHandTileFeltLocalY(east, OriginalSeat.East);
    const raised = createDefaultTableSeatHandTuning();
    replaceTableSeatHandTuningForTest({
      ...raised,
      seatPlacementByOriginalSeat: {
        ...raised.seatPlacementByOriginalSeat,
        [OriginalSeat.East]: {
          ...raised.seatPlacementByOriginalSeat[OriginalSeat.East],
          [TableSeatHandSeatTuningKey.FeltLocalYOffset]: 0.05,
        },
      },
    });
    const after = getSeatHandTileFeltLocalY(east, OriginalSeat.East);
    expect(after - before).toBeCloseTo(0.05, 5);
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
  });

  it('applies per-seat along-player-right tuning to world placement', () => {
    const defaults = createDefaultTableSeatHandTuning();
    replaceTableSeatHandTuningForTest(defaults);
    const east = getCompassSeatWorldPosition(OriginalSeat.East);
    const before = getSeatHandTileCenterWorldXZ(east.x, east.z, OriginalSeat.East, 0, 13, true, 14);
    replaceTableSeatHandTuningForTest({
      ...defaults,
      seatPlacementByOriginalSeat: {
        ...defaults.seatPlacementByOriginalSeat,
        [OriginalSeat.East]: {
          ...defaults.seatPlacementByOriginalSeat[OriginalSeat.East],
          [TableSeatHandSeatTuningKey.AlongPlayerRight]: 0.25,
        },
      },
    });
    const after = getSeatHandTileCenterWorldXZ(east.x, east.z, OriginalSeat.East, 0, 13, true, 14);
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(0.1);
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
  });

  it('keeps the player-left tile (slot 0) fixed when the concealed count shrinks', () => {
    const east = getCompassSeatWorldPosition(OriginalSeat.East);
    const fullHandLeft = getSeatHandTileCenterWorldXZ(
      east.x,
      east.z,
      OriginalSeat.East,
      0,
      14,
      true,
      14,
    );
    const shorterHandLeft = getSeatHandTileCenterWorldXZ(
      east.x,
      east.z,
      OriginalSeat.East,
      0,
      10,
      true,
      14,
    );
    expect(shorterHandLeft.x).toBeCloseTo(fullHandLeft.x, 5);
    expect(shorterHandLeft.z).toBeCloseTo(fullHandLeft.z, 5);
  });

  it('separates the newest (tsumo) tile on the player-right end of the hand', () => {
    const east = getCompassSeatWorldPosition(OriginalSeat.East);
    const basis = getTableSeatViewBasisXZ(east.x, east.z);
    function alongPlayerRightOf(center: { x: number; z: number }): number {
      return (center.x - east.x) * basis.playerRight.x + (center.z - east.z) * basis.playerRight.z;
    }
    const secondToLast = getSeatHandTileCenterWorldXZ(
      east.x,
      east.z,
      OriginalSeat.East,
      12,
      14,
      true,
      14,
    );
    const tsumo = getSeatHandTileCenterWorldXZ(east.x, east.z, OriginalSeat.East, 13, 14, true, 14);
    expect(alongPlayerRightOf(tsumo)).toBeGreaterThan(alongPlayerRightOf(secondToLast));
  });

  it('keeps each seat hand outside the wall ring', () => {
    for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
      const seat = getCompassSeatWorldPosition(originalSeat);
      const center = getSeatHandTileCenterWorldXZ(seat.x, seat.z, originalSeat, 0, 13, true, 14);
      const radiusFromOrigin = Math.hypot(center.x, center.z);
      expect(radiusFromOrigin).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN + 0.4);
    }
  });
});
