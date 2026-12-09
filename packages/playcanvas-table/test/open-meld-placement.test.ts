import { describe, expect, it } from 'vitest';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import { getOpenMeldTileCenterWorldXZ } from '../src/open-meld-placement.js';
import { getSeatHandSlotOffsetAlongPlayerRight } from '../src/seat-hand-placement.js';

describe('open meld placement', () => {
  it('places open melds on the player-right side of the hand row', () => {
    const seatIndex = 0;
    const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
    const concealedCount = 13;
    const normalHandSize = 14;
    const isTsumoSlot = concealedCount >= normalHandSize;
    const rightHandAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
      0,
      concealedCount,
      isTsumoSlot,
      normalHandSize,
      normalHandSize,
    );
    const meldNearHand = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      0,
      0,
      concealedCount,
      normalHandSize,
      normalHandSize,
    );
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    const handCenter = {
      x: seat.x + rightHandAlongPlayerRight * basis.playerRight.x,
      z: seat.z + rightHandAlongPlayerRight * basis.playerRight.z,
    };
    const offsetX = meldNearHand.x - handCenter.x;
    const offsetZ = meldNearHand.z - handCenter.z;
    const alongPlayerRight = offsetX * basis.playerRight.x + offsetZ * basis.playerRight.z;
    expect(alongPlayerRight).toBeGreaterThan(0.05);
  });
});
