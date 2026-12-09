import { describe, expect, it } from 'vitest';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { getOpenMeldTileCenterWorldXZ } from '../src/open-meld-placement.js';

describe('open meld placement', () => {
  it('places meld tiles further toward center than the left end of the hand row', () => {
    const seatIndex = 0;
    const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
    const concealedCount = 13;
    const leftHand = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      0,
      2,
      concealedCount,
      14,
    );
    const meldTileTowardCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      0,
      0,
      concealedCount,
      14,
    );
    const deltaX = meldTileTowardCenter.x - leftHand.x;
    const deltaZ = meldTileTowardCenter.z - leftHand.z;
    const distanceFromHand = Math.hypot(deltaX, deltaZ);
    expect(distanceFromHand).toBeGreaterThan(0.1);
  });
});
