import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import { getTableSeatViewBasisXZ } from '../src/table-seat-planar-geometry.js';
import { COMPASS_SEAT_WORLD_POSITIONS } from '../src/table-world-layout.js';
import {
  getOpenMeldSetSpanAlongPlayerRight,
  getOpenMeldTileCenterOffsetAlongPlayerRightInSet,
  getOpenMeldTileCenterWorldXZ,
  getOpenMeldTileFootprintAlongPlayerRight,
  getOpenMeldTileCenterAlongTowardSeat,
} from '../src/open-meld-placement.js';
import {
  getSeatHandSlotOffsetAlongPlayerRight,
  getSeatHandTileCenterWorldXZ,
} from '../src/seat-hand-placement.js';
import {
  DISCARD_TILE_WORLD_DEPTH,
  DISCARD_TILE_WORLD_WIDTH,
} from '../src/discard-pond-placement.js';
import { MeldKind } from '@paifu/game-protocol';
import { TableOpenMeldTileOrientation, type TableOpenMeld } from '../src/table-view-model.js';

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
    const meld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const meldNearHand = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      meld,
      0,
      [],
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

  it('widens spacing when the called tile is rotated in the row', () => {
    const faceUpOnly = {
      kind: MeldKind.Chi,
      tiles: [
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man2, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man3, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    } satisfies TableOpenMeld;
    const withRotatedCenter = {
      kind: MeldKind.Chi,
      tiles: [
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        {
          tileId: TileId.Man2,
          displayLabel: '',
          orientation: TableOpenMeldTileOrientation.CalledInPlane,
        },
        { tileId: TileId.Man3, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    } satisfies TableOpenMeld;
    const uniformSpan = getOpenMeldSetSpanAlongPlayerRight(faceUpOnly.tiles);
    const rotatedSpan = getOpenMeldSetSpanAlongPlayerRight(withRotatedCenter.tiles);
    expect(rotatedSpan).toBeGreaterThan(uniformSpan);

    const center0 = getOpenMeldTileCenterOffsetAlongPlayerRightInSet(withRotatedCenter.tiles, 0);
    const center1 = getOpenMeldTileCenterOffsetAlongPlayerRightInSet(withRotatedCenter.tiles, 1);
    const center2 = getOpenMeldTileCenterOffsetAlongPlayerRightInSet(withRotatedCenter.tiles, 2);
    const centerDistance01 = center1 - center0;
    const centerDistance12 = center2 - center1;
    const minCenterDistance01 =
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.FaceUp) * 0.5 +
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.CalledInPlane) * 0.5;
    const minCenterDistance12 =
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.CalledInPlane) * 0.5 +
      getOpenMeldTileFootprintAlongPlayerRight(TableOpenMeldTileOrientation.FaceUp) * 0.5;
    expect(centerDistance01).toBeGreaterThanOrEqual(minCenterDistance01 - 1e-6);
    expect(centerDistance12).toBeGreaterThanOrEqual(minCenterDistance12 - 1e-6);
    expect(centerDistance01).toBeLessThan(minCenterDistance01 + 0.01);
  });

  it('lines face-up meld center along toward-seat with the hand row center', () => {
    const seatIndex = 0;
    const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
    const concealedCount = 11;
    const normalHandSize = 14;
    const meld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const meldCenter = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      meld,
      0,
      [],
      concealedCount,
      normalHandSize,
      normalHandSize,
    );
    const handCenter = getSeatHandTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      0,
      concealedCount,
      concealedCount >= normalHandSize,
      normalHandSize,
      normalHandSize,
    );
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    const meldAlongTowardSeat =
      (meldCenter.x - seat.x) * basis.towardSeat.x + (meldCenter.z - seat.z) * basis.towardSeat.z;
    const handAlongTowardSeat =
      (handCenter.x - seat.x) * basis.towardSeat.x + (handCenter.z - seat.z) * basis.towardSeat.z;
    expect(meldAlongTowardSeat).toBeCloseTo(handAlongTowardSeat, 5);
  });

  it('places the meld row outside the hand player-right edge', () => {
    const seatIndex = 0;
    const seat = COMPASS_SEAT_WORLD_POSITIONS[seatIndex]!;
    const concealedCount = 11;
    const normalHandSize = 14;
    const isTsumoSlot = concealedCount >= normalHandSize;
    const rightHandCenterAlongPlayerRight = getSeatHandSlotOffsetAlongPlayerRight(
      0,
      concealedCount,
      isTsumoSlot,
      normalHandSize,
      normalHandSize,
    );
    const handPlayerRightEdge = rightHandCenterAlongPlayerRight + DISCARD_TILE_WORLD_WIDTH * 0.5;
    const meld: TableOpenMeld = {
      kind: MeldKind.Pon,
      tiles: [
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
        { tileId: TileId.Man1, displayLabel: '', orientation: TableOpenMeldTileOrientation.FaceUp },
      ],
    };
    const meldNearHand = getOpenMeldTileCenterWorldXZ(
      seat.x,
      seat.z,
      seatIndex,
      meld,
      0,
      [],
      concealedCount,
      normalHandSize,
      normalHandSize,
    );
    const basis = getTableSeatViewBasisXZ(seat.x, seat.z);
    const offsetX = meldNearHand.x - seat.x;
    const offsetZ = meldNearHand.z - seat.z;
    const meldAlongPlayerRight = offsetX * basis.playerRight.x + offsetZ * basis.playerRight.z;
    const meldLeadingEdge = meldAlongPlayerRight - DISCARD_TILE_WORLD_WIDTH * 0.5;
    expect(meldLeadingEdge).toBeGreaterThan(handPlayerRightEdge - 1e-5);
  });

  it('uses default toward-seat edge alignment (face-up back + ½ depth, rotated back − ½ width)', () => {
    const backEdge = 0;
    const faceUpCenter = getOpenMeldTileCenterAlongTowardSeat(
      backEdge,
      TableOpenMeldTileOrientation.FaceUp,
    );
    const rotatedCenter = getOpenMeldTileCenterAlongTowardSeat(
      backEdge,
      TableOpenMeldTileOrientation.CalledInPlane,
    );
    expect(rotatedCenter).toBeLessThan(faceUpCenter);
  });
});
