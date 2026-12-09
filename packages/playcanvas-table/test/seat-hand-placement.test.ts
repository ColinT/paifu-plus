import { describe, expect, it } from 'vitest';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { getSeatHandTileCenterWorldXZ } from '../src/seat-hand-placement.js';
import { WALL_INNER_FACE_FROM_ORIGIN } from '../src/wall-placement.js';
import {
  replaceTableSeatHandTuningForTest,
  TableSeatHandSeatTuningKey,
  createDefaultTableSeatHandTuning,
  setTableSeatHandSeatTuning,
} from '../src/table-seat-hand-tuning.js';

describe('seat hand placement', () => {
  it('anchors the hand row at the compass seat, not at the table center', () => {
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const center = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 0, 13, true);
    const distanceFromSeat = Math.hypot(center.x - east.x, center.z - east.z);
    expect(distanceFromSeat).toBeGreaterThan(0.2);
    expect(Math.hypot(center.x, center.z)).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN + 0.5);
  });

  it('applies per-seat along-player-right tuning to world placement', () => {
    const defaults = createDefaultTableSeatHandTuning();
    replaceTableSeatHandTuningForTest(defaults);
    const east = COMPASS_SEAT_WORLD_POSITIONS[0]!;
    const before = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 0, 13, true);
    setTableSeatHandSeatTuning(0, TableSeatHandSeatTuningKey.AlongPlayerRight, 0.25);
    const after = getSeatHandTileCenterWorldXZ(east.x, east.z, 0, 0, 13, true);
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(0.1);
    replaceTableSeatHandTuningForTest(createDefaultTableSeatHandTuning());
  });

  it('keeps each seat hand outside the wall ring', () => {
    for (let seatIndex = 0; seatIndex < COMPASS_SEAT_WORLD_POSITIONS.length; seatIndex += 1) {
      const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
      const center = getSeatHandTileCenterWorldXZ(seat.x, seat.z, seatIndex, 0, 13, true);
      const radiusFromOrigin = Math.hypot(center.x, center.z);
      expect(radiusFromOrigin).toBeGreaterThan(WALL_INNER_FACE_FROM_ORIGIN + 0.4);
    }
  });
});
